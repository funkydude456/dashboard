import express from "express";
import multer from "multer";
import { storage } from "../storage";
import { ZodError } from "zod";
import { insertPressureDataSchema, updatePressureDataSchema, appState } from "@shared/schema";
import { getDB } from "../db";
import { eq } from "drizzle-orm";
import * as XLSX from 'xlsx';
import ExcelJS from 'exceljs';
import pg from 'pg';

const router = express.Router();

// Configure multer for file uploads
const upload = multer({
  storage: multer.memoryStorage(),
  limits: {
    fileSize: 10 * 1024 * 1024, // 10MB limit
  },
});

// Middleware to require admin rights
const requireAdmin = (req: express.Request, res: express.Response, next: express.NextFunction) => {
  if (!req.session || !req.session.userId || !req.session.isAdmin) {
    return res.status(403).json({ error: "Admin access required" });
  }
  next();
};

// Get historical pressure data with date range filters
router.get("/historical", async (req, res) => {
  try {
    const { startDate, endDate, region, scheme_id, village_name, esr_name } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: "startDate and endDate are required" });
    }
    
    const filter = {
      startDate: startDate as string,
      endDate: endDate as string,
      region: region as string | undefined,
      scheme_id: scheme_id as string | undefined,
      village_name: village_name as string | undefined,
      esr_name: esr_name as string | undefined,
    };
    
    console.log("Historical pressure data request:", filter);
    
    const historicalData = await storage.getHistoricalPressureData(filter);
    
    console.log(`Returning ${historicalData.length} historical pressure records`);
    res.json(historicalData);
  } catch (error) {
    console.error("Error getting historical pressure data:", error);
    res.status(500).json({ error: "Failed to get historical pressure data" });
  }
});

// Get all pressure data with optional filters
router.get("/", async (req, res) => {
  try {
    const { region, pressureRange, minPressure, maxPressure } = req.query;
    
    console.log("Pressure API Request Filters:", {
      region,
      pressureRange,
      minPressure,
      maxPressure
    });
    
    const filter: any = {};
    if (region) filter.region = region as string;
    if (pressureRange) filter.pressureRange = pressureRange as 'below_0.2' | 'between_0.2_0.7' | 'above_0.7' | 'consistent_zero' | 'consistent_below' | 'consistent_optimal' | 'consistent_above';
    if (minPressure) filter.minPressure = parseFloat(minPressure as string);
    if (maxPressure) filter.maxPressure = parseFloat(maxPressure as string);
    
    console.log("Applied pressure filter object:", filter);
    
    const pressureData = await storage.getAllPressureData(filter);
    console.log(`Returning ${pressureData.length} pressure records after filtering`);
    
    // For debugging - log a sample of the first few data points
    if (pressureData.length > 0) {
      const sampleData = pressureData.slice(0, Math.min(3, pressureData.length)).map(item => ({
        scheme_id: item.scheme_id,
        region: item.region,
        village_name: item.village_name,
        esr_name: item.esr_name,
        pressure_value_7: item.pressure_value_7
      }));
      console.log("Sample pressure data:", sampleData);
    }
    
    res.json(pressureData);
  } catch (error) {
    console.error("Error getting pressure data:", error);
    res.status(500).json({ error: "Failed to get pressure data" });
  }
});

// Get dashboard statistics for pressure data
router.get("/dashboard-stats", async (req, res) => {
  try {
    const { region } = req.query;
    const stats = await storage.getPressureDashboardStats(region as string | undefined);
    
    // Get last import statistics from app_state
    try {
      const db = await getDB();
      const lastImportResult = await db
        .select()
        .from(appState)
        .where(eq(appState.key, "last_pressure_import"));
      
      if (lastImportResult.length > 0) {
        const lastImport = lastImportResult[0].value as any;
        // Add last import statistics to the response
        res.json({
          ...stats,
          lastImport: {
            inserted: lastImport.inserted || 0,
            updated: lastImport.updated || 0,
            totalProcessed: lastImport.totalProcessed || 0,
            timestamp: lastImport.timestamp,
            errors: lastImport.errors || 0
          }
        });
      } else {
        // No import statistics found, return just the dashboard stats
        res.json(stats);
      }
    } catch (appStateError) {
      console.error("Error fetching last import stats:", appStateError);
      // Still return the main stats even if we couldn't get the import stats
      res.json(stats);
    }
  } catch (error) {
    console.error("Error getting pressure dashboard stats:", error);
    res.status(500).json({ error: "Failed to get pressure dashboard statistics" });
  }
});

// Get pressure sensors with no water (cross-referenced with water consumption)
router.get("/no-water-sensors", async (req, res) => {
  try {
    const { region } = req.query;
    console.log("Fetching pressure sensors with no water for region:", region);
    
    const result = await storage.getPressureSensorsWithNoWater(region as string | undefined);
    
    res.json({
      success: true,
      data: result,
      message: `Found ${result.totalNoWaterSensors} pressure sensors with no water`
    });
  } catch (error) {
    console.error("Error getting pressure sensors with no water:", error);
    res.status(500).json({ 
      error: "Failed to get pressure sensors with no water",
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

// Get pressure sensors with water (cross-referenced with water consumption)
router.get("/with-water-sensors", async (req, res) => {
  try {
    const { region } = req.query;
    console.log("Fetching pressure sensors with water for region:", region);
    
    const result = await storage.getPressureSensorsWithWater(region as string | undefined);
    
    res.json({
      success: true,
      data: result,
      message: `Found ${result.totalWithWaterSensors} pressure sensors with water`
    });
  } catch (error) {
    console.error("Error getting pressure sensors with water:", error);
    res.status(500).json({ 
      error: "Failed to get pressure sensors with water",
      details: error instanceof Error ? error.message : String(error)
    });
  }
});

// Get single pressure record by composite key
router.get("/:schemeId/:villageName/:esrName", async (req, res) => {
  try {
    const { schemeId, villageName, esrName } = req.params;
    
    // URL decode parameters since they might contain spaces or special characters
    const decodedVillageName = decodeURIComponent(villageName);
    const decodedEsrName = decodeURIComponent(esrName);
    
    const pressureData = await storage.getPressureDataByCompositeKey(
      schemeId,
      decodedVillageName,
      decodedEsrName
    );
    
    if (!pressureData) {
      return res.status(404).json({ error: "Pressure data not found" });
    }
    
    res.json(pressureData);
  } catch (error) {
    console.error("Error getting pressure data record:", error);
    res.status(500).json({ error: "Failed to get pressure data record" });
  }
});

// Create new pressure data record (admin only)
router.post("/", requireAdmin, async (req, res) => {
  try {
    const data = req.body;
    
    // Validate data with Zod
    const validatedData = insertPressureDataSchema.parse(data);
    
    const result = await storage.createPressureData(validatedData);
    res.status(201).json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({ error: error.errors });
    } else {
      console.error("Error creating pressure data:", error);
      res.status(500).json({ error: "Failed to create pressure data" });
    }
  }
});

// Update existing pressure data (admin only)
router.put("/:schemeId/:villageName/:esrName", requireAdmin, async (req, res) => {
  try {
    const { schemeId, villageName, esrName } = req.params;
    const data = req.body;
    
    // URL decode parameters
    const decodedVillageName = decodeURIComponent(villageName);
    const decodedEsrName = decodeURIComponent(esrName);
    
    // Validate data with Zod
    const validatedData = updatePressureDataSchema.parse(data);
    
    const result = await storage.updatePressureData(
      schemeId,
      decodedVillageName,
      decodedEsrName,
      validatedData
    );
    
    res.json(result);
  } catch (error) {
    if (error instanceof ZodError) {
      res.status(400).json({ error: error.errors });
    } else {
      console.error("Error updating pressure data:", error);
      res.status(500).json({ error: "Failed to update pressure data" });
    }
  }
});

// Delete pressure data (admin only)
router.delete("/:schemeId/:villageName/:esrName", requireAdmin, async (req, res) => {
  try {
    const { schemeId, villageName, esrName } = req.params;
    
    // URL decode parameters
    const decodedVillageName = decodeURIComponent(villageName);
    const decodedEsrName = decodeURIComponent(esrName);
    
    const success = await storage.deletePressureData(
      schemeId,
      decodedVillageName,
      decodedEsrName
    );
    
    if (success) {
      res.status(204).send();
    } else {
      res.status(404).json({ error: "Pressure data not found" });
    }
  } catch (error) {
    console.error("Error deleting pressure data:", error);
    res.status(500).json({ error: "Failed to delete pressure data" });
  }
});

// Import pressure data from CSV file (admin only)
router.post("/import/csv", requireAdmin, upload.single("file"), async (req, res) => {
  try {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }
    
    console.log("CSV Import - File received:", {
      originalname: req.file.originalname,
      mimetype: req.file.mimetype,
      size: req.file.size,
      encoding: req.file.encoding
    });
    
    // Check if file is empty
    if (req.file.size === 0) {
      return res.status(400).json({ error: "Uploaded file is empty" });
    }
    
    // Check for CSV mimetype (though not always reliable)
    if (req.file.mimetype !== 'text/csv' && 
        !req.file.originalname.toLowerCase().endsWith('.csv')) {
      return res.status(400).json({ 
        error: "Invalid file format", 
        details: "Please upload a CSV file with .csv extension"
      });
    }
    
    // Log a preview of the file content for debugging
    const filePreview = req.file.buffer.toString('utf8').substring(0, 200);
    console.log("CSV content preview:", filePreview);
    
    // Check if content is likely not CSV by looking for HTML or XML tags
    if (filePreview.includes('<!DOCTYPE') || 
        filePreview.includes('<html') || 
        filePreview.trim().startsWith('<')) {
      return res.status(400).json({ 
        error: "Invalid file content", 
        details: "The file appears to be HTML or XML, not a CSV file",
        preview: filePreview.substring(0, 100)
      });
    }
    
    // Check if the user wants to clear existing data before import
    const clearExisting = req.body.clearExisting === 'true';
    
    // Process CSV file with improved error handling
    try {
      // Pass the clearExisting option to the import function
      const result = await storage.importPressureDataFromCSV(req.file.buffer, { clearExisting });
      console.log(`CSV import completed successfully (clearExisting=${clearExisting}):`, result);
      res.json(result);
    } catch (importError: any) {
      console.error("Detailed CSV import error:", importError);
      // Send detailed error to client
      res.status(500).json({ 
        error: "Failed to import pressure data from CSV", 
        details: importError.message || String(importError),
        preview: filePreview
      });
    }
  } catch (error: any) {
    console.error("Error in CSV upload route:", error);
    res.status(500).json({ 
      error: "Failed to process CSV file upload",
      details: error.message || String(error)
    });
  }
});

// Export historical pressure data to Excel
router.get("/export/historical", async (req, res) => {
  try {
    const { startDate, endDate, region, searchQuery, commissioned, fullyCompleted, schemeStatus, pressureRange } = req.query;
    
    if (!startDate || !endDate) {
      return res.status(400).json({ error: "startDate and endDate are required" });
    }
    
    const filter = {
      startDate: startDate as string,
      endDate: endDate as string,
      region: region as string | undefined,
    };
    
    console.log("Historical pressure export request:", filter);
    
    // Get the raw historical data first
    const rawHistoricalData = await storage.getHistoricalPressureData(filter);
    
    if (rawHistoricalData.length === 0) {
      return res.status(404).json({ 
        error: "No historical data found for the specified date range" 
      });
    }
    
    // Get scheme status data for filtering
    let schemeStatusData: any[] = [];
    try {
      schemeStatusData = await storage.getAllSchemes();
    } catch (error) {
      console.warn("Could not fetch scheme status data for filtering:", error);
    }
    
    // Create a map of scheme statuses for quick lookup
    const schemeStatusMap = new Map();
    schemeStatusData.forEach((status) => {
      schemeStatusMap.set(status.scheme_id, status);
    });
    
    // Apply filters to the historical data
    let filteredHistoricalData = rawHistoricalData;
    
    // Apply search query filter
    if (searchQuery && typeof searchQuery === 'string') {
      const query = searchQuery.toLowerCase();
      filteredHistoricalData = filteredHistoricalData.filter(item =>
        item.scheme_name?.toLowerCase().includes(query) ||
        item.region?.toLowerCase().includes(query) ||
        item.village_name?.toLowerCase().includes(query) ||
        item.esr_name?.toLowerCase().includes(query)
      );
    }
    
    // Apply commissioned status filter
    if (commissioned && commissioned !== "all") {
      filteredHistoricalData = filteredHistoricalData.filter(item => {
        const status = schemeStatusMap.get(item.scheme_id);
        return status && status.mjp_commissioned === commissioned;
      });
    }
    
    // Apply fully completed filter
    if (fullyCompleted && fullyCompleted !== "all") {
      filteredHistoricalData = filteredHistoricalData.filter(item => {
        const status = schemeStatusMap.get(item.scheme_id);
        return status && status.mjp_fully_completed === fullyCompleted;
      });
    }
    
    // Apply scheme status filter
    if (schemeStatus && schemeStatus !== "all") {
      filteredHistoricalData = filteredHistoricalData.filter(item => {
        const status = schemeStatusMap.get(item.scheme_id);
        if (!status) return false;
        
        if (schemeStatus === "Connected") {
          return status.fully_completion_scheme_status !== "Not-Connected";
        }
        return status.fully_completion_scheme_status === schemeStatus;
      });
    }
    
    // Apply pressure range filter
    if (pressureRange && pressureRange !== "all") {
      filteredHistoricalData = filteredHistoricalData.filter(item => {
        const value = parseFloat(String(item.pressure_value || 0));
        
        switch (pressureRange) {
          case "below_0.2":
            return value >= 0 && value < 0.2;
          case "between_0.2_0.7":
            return value >= 0.2 && value <= 0.7;
          case "above_0.7":
            return value > 0.7;
          case "consistent_zero":
            return value === 0;
          default:
            return true;
        }
      });
    }
    
    console.log(`Filtered historical data from ${rawHistoricalData.length} to ${filteredHistoricalData.length} records`);
    
    const historicalData = filteredHistoricalData;
    
    if (historicalData.length === 0) {
      return res.status(404).json({ 
        error: "No historical data found for the specified date range" 
      });
    }
    
    // Transform data for Excel export - match chlorine format with dates as columns
    // Group by ESR and create date-wise columns (one column per date)
    const esrMap = new Map();
    
    // Helper function to format date for column headers
    const formatDateForColumn = (dateStr: string): string => {
      // Handle different date formats and convert to a standard display format
      const date = parseDate(dateStr);
      if (date) {
        return date.toISOString().split('T')[0]; // YYYY-MM-DD format
      }
      return dateStr; // fallback to original string
    };
    
    // Helper function to parse various date formats (same as in chlorine export)
    const parseDate = (dateStr: string): Date | null => {
      if (!dateStr) return null;
      
      // Handle YYYY-MM-DD format
      if (/^\d{4}-\d{2}-\d{2}$/.test(dateStr)) {
        return new Date(dateStr);
      }
      
      // Handle DD-MMM-YY format (e.g., "03-Jun-25")
      if (/^\d{1,2}-[A-Za-z]{3}-\d{2}$/.test(dateStr)) {
        const [day, month, year] = dateStr.split('-');
        const fullYear = parseInt(year) + 2000; // Assume 20xx
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                           'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthIndex = monthNames.indexOf(month);
        if (monthIndex !== -1) {
          return new Date(fullYear, monthIndex, parseInt(day));
        }
      }
      
      // Handle DD-MMM-YYYY format (e.g., "31-Jul-2025")
      if (/^\d{1,2}-[A-Za-z]{3}-\d{4}$/.test(dateStr)) {
        const [day, month, year] = dateStr.split('-');
        const fullYear = parseInt(year);
        const monthNames = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 
                           'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
        const monthIndex = monthNames.indexOf(month);
        if (monthIndex !== -1) {
          return new Date(fullYear, monthIndex, parseInt(day));
        }
      }
      
      // Handle Excel numeric date format
      if (/^\d+\.?\d*$/.test(dateStr)) {
        const daysSince1900 = parseFloat(dateStr);
        const baseDate = new Date(1900, 0, 1);
        return new Date(baseDate.getTime() + (daysSince1900 - 2) * 24 * 60 * 60 * 1000);
      }
      
      return null;
    };
    
    // Generate ALL dates in the range (not just dates with data)
    const generateDateRange = (start: string, end: string): string[] => {
      const startDateObj = new Date(start);
      const endDateObj = new Date(end);
      const dates = [];
      
      const currentDate = new Date(startDateObj);
      while (currentDate <= endDateObj) {
        dates.push(currentDate.toISOString().split('T')[0]); // YYYY-MM-DD format
        currentDate.setDate(currentDate.getDate() + 1);
      }
      
      return dates;
    };
    
    // Get complete date range in ascending order
    const sortedDates = generateDateRange(startDate as string, endDate as string);
    
    // Also collect dates that exist in data for comparison
    const dataDateSet = new Set<string>();
    historicalData.forEach(record => {
      const formattedDate = formatDateForColumn(record.measurement_date);
      dataDateSet.add(formattedDate);
    });
    
    console.log(`Sorted dates for pressure export: ${sortedDates.slice(0, 5).join(', ')}...`);
    
    historicalData.forEach(record => {
      const esrKey = `${record.scheme_id}_${record.village_name}_${record.esr_name}`;
      
      if (!esrMap.has(esrKey)) {
        const baseData: any = {
          'Scheme ID': record.scheme_id,
          'Scheme Name': record.scheme_name,
          'Village Name': record.village_name,
          'ESR Name': record.esr_name,
          'Region': record.region,
          'Circle': record.circle,
          'Division': record.division,
          'Sub Division': record.sub_division,
          'Block': record.block
        };
        
        // Initialize all date columns with null values in sorted order
        sortedDates.forEach(date => {
          baseData[date] = null;
        });
        
        esrMap.set(esrKey, baseData);
      }
      
      // Add pressure value for the specific date
      const formattedDate = formatDateForColumn(record.measurement_date);
      const esrData = esrMap.get(esrKey);
      if (esrData) {
        const rawValue = record.pressure_value;
        let numericValue: number | null = null;
        
        if (rawValue === 0 || String(rawValue) === '0' || String(rawValue) === '0.0' || String(rawValue) === '0.00') {
          numericValue = 0;
        } else if (rawValue != null) {
          const parsed = parseFloat(String(rawValue));
          numericValue = isNaN(parsed) ? null : parsed;
        }
        
        esrData[formattedDate] = numericValue;
      }
    });
    
    // Create workbook and worksheet using ExcelJS
    const workbook = new ExcelJS.Workbook();
    const worksheet = workbook.addWorksheet("Pressure Historical Data");
    
    // Build header row
    const headerRow = [
      'Scheme ID', 'Scheme Name', 'Village Name', 'ESR Name',
      'Region', 'Circle', 'Division', 'Sub Division', 'Block',
      ...sortedDates
    ];
    
    worksheet.addRow(headerRow);
    
    // Add data rows
    Array.from(esrMap.values()).forEach((row: any) => {
      const dataRow = [
        row['Scheme ID'],
        row['Scheme Name'],
        row['Village Name'],
        row['ESR Name'],
        row['Region'],
        row['Circle'],
        row['Division'],
        row['Sub Division'],
        row['Block'],
        ...sortedDates.map(date => row[date] !== null && row[date] !== undefined ? row[date] : '')
      ];
      worksheet.addRow(dataRow);
    });
    
    // Style header row with sky blue background
    const headerRowObj = worksheet.getRow(1);
    headerRowObj.eachCell((cell) => {
      cell.fill = {
        type: 'pattern',
        pattern: 'solid',
        fgColor: { argb: 'FF87CEEB' } // Sky blue color
      };
      cell.font = { color: { argb: 'FFFFFFFF' }, bold: true }; // White bold text
      cell.alignment = { horizontal: 'center' };
      cell.border = {
        top: { style: 'thin' },
        bottom: { style: 'thin' },
        left: { style: 'thin' },
        right: { style: 'thin' }
      };
    });
    
    // Set column widths
    worksheet.columns = [
      { width: 12 },  // Scheme ID
      { width: 25 },  // Scheme Name
      { width: 20 },  // Village Name
      { width: 20 },  // ESR Name
      { width: 15 },  // Region
      { width: 15 },  // Circle
      { width: 15 },  // Division
      { width: 18 },  // Sub Division
      { width: 15 },  // Block
      ...sortedDates.map(() => ({ width: 12 })) // Date columns
    ];
    
    // Generate filename with applied filters
    let fileName = `Pressure_Historical_Data_${startDate}_to_${endDate}`;
    
    if (region && region !== "all") {
      fileName += `_${region}`;
    }
    
    if (searchQuery && typeof searchQuery === 'string') {
      fileName += `_Search-${searchQuery.replace(/[^a-zA-Z0-9]/g, '')}`;
    }
    
    if (commissioned && commissioned !== "all") {
      fileName += `_Commissioned-${commissioned}`;
    }
    
    if (fullyCompleted && fullyCompleted !== "all") {
      fileName += `_FullyCompleted-${fullyCompleted}`;
    }
    
    if (schemeStatus && schemeStatus !== "all") {
      fileName += `_Status-${schemeStatus}`;
    }
    
    if (pressureRange && pressureRange !== "all") {
      fileName += `_Range-${pressureRange}`;
    }
    
    fileName += `_${new Date().toISOString().split('T')[0]}.xlsx`;
    
    // Generate Excel buffer
    const buffer = await workbook.xlsx.writeBuffer();
    
    // Set response headers for file download
    res.setHeader('Content-Type', 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet');
    res.setHeader('Content-Disposition', `attachment; filename=${fileName}`);
    
    console.log(`Exporting ${esrMap.size} ESRs with historical pressure data to Excel`);
    
    // Send the buffer
    res.send(buffer);
  } catch (error) {
    console.error("Error exporting historical pressure data:", error);
    res.status(500).json({ error: "Failed to export historical pressure data" });
  }
});

// New endpoint for filtered pressure ESR lists (for dashboard mini-table clicks)
router.get('/esrs/filtered', async (req, res) => {
  try {
    const { region, category } = req.query;
    console.log('Filtering pressure ESRs with:', { region, category });

    const { Pool } = pg;
    const pool = new Pool({ connectionString: process.env.DATABASE_URL });
    const client = await pool.connect();

    try {
      // First get sensors with water data
      const sensorsWithWaterQuery = `
        SELECT DISTINCT p.region, p.circle, p.division, p.sub_division, p.block, p.village_name, p.esr_name
        FROM pressure_table p
        INNER JOIN water_scheme_data w ON (
          p.region = w.region AND 
          p.village_name = w.village_name AND 
          p.esr_name = w.esr_name
        )
        WHERE (w.water_value_day1 > 0 OR w.water_value_day2 > 0 OR w.water_value_day3 > 0 OR 
               w.water_value_day4 > 0 OR w.water_value_day5 > 0 OR w.water_value_day6 > 0 OR w.water_value_day7 > 0)
      `;
      
      const sensorsWithWater = await client.query(sensorsWithWaterQuery);
      const sensorKeys = new Set(
        sensorsWithWater.rows.map(row => 
          `${row.region}|${row.circle}|${row.division}|${row.sub_division}|${row.block}|${row.village_name}|${row.esr_name}`
        )
      );

      let query = 'SELECT * FROM pressure_table';
      const queryParams: any[] = [];
      const conditions: string[] = [];

      // Filter by region
      if (region && region !== 'TOTAL') {
        conditions.push('region = $' + (queryParams.length + 1));
        queryParams.push(region);
      }

      // Apply category-specific filtering using exact dashboard logic
      if (category) {
        switch (category) {
          case 'optimal':
            conditions.push('pressure_value_7 BETWEEN 0.2 AND 0.7');
            break;
          case 'above-range':
            conditions.push('pressure_value_7 > 0.7');
            break;
          case 'below-range':
            conditions.push('(pressure_value_7 < 0.2 OR pressure_value_7 IS NULL)');
            break;
          case 'consistent-below':
            conditions.push(`(
              (pressure_value_1 < 0.2 OR pressure_value_1 IS NULL) AND
              (pressure_value_2 < 0.2 OR pressure_value_2 IS NULL) AND
              (pressure_value_3 < 0.2 OR pressure_value_3 IS NULL) AND
              (pressure_value_4 < 0.2 OR pressure_value_4 IS NULL) AND
              (pressure_value_5 < 0.2 OR pressure_value_5 IS NULL) AND
              (pressure_value_6 < 0.2 OR pressure_value_6 IS NULL) AND
              (pressure_value_7 < 0.2 OR pressure_value_7 IS NULL)
            )`);
            break;
          case 'consistent-optimal':
            conditions.push(`(
              pressure_value_1 BETWEEN 0.2 AND 0.7 AND pressure_value_2 BETWEEN 0.2 AND 0.7 AND
              pressure_value_3 BETWEEN 0.2 AND 0.7 AND pressure_value_4 BETWEEN 0.2 AND 0.7 AND
              pressure_value_5 BETWEEN 0.2 AND 0.7 AND pressure_value_6 BETWEEN 0.2 AND 0.7 AND
              pressure_value_7 BETWEEN 0.2 AND 0.7
            )`);
            break;
          case 'consistent-above':
            conditions.push(`(
              pressure_value_1 > 0.7 AND pressure_value_2 > 0.7 AND pressure_value_3 > 0.7 AND
              pressure_value_4 > 0.7 AND pressure_value_5 > 0.7 AND pressure_value_6 > 0.7 AND pressure_value_7 > 0.7
            )`);
            break;
        }
      }

      if (conditions.length > 0) {
        query += ' WHERE ' + conditions.join(' AND ');
      }

      query += ' ORDER BY region, village_name, esr_name';

      console.log('Executing pressure query:', query);
      const result = await client.query(query, queryParams);
      
      // Filter to only include sensors with water data
      const filteredData = result.rows.filter(row => {
        const key = `${row.region}|${row.circle}|${row.division}|${row.sub_division}|${row.block}|${row.village_name}|${row.esr_name}`;
        return sensorKeys.has(key);
      });

      console.log(`Found ${filteredData.length} pressure ESRs matching criteria (with water)`);
      
      res.json({
        success: true,
        data: filteredData,
        count: filteredData.length,
        filters: { region, category, type: 'pressure' }
      });
    } finally {
      client.release();
      pool.end();
    }
  } catch (error) {
    console.error('Error filtering pressure ESRs:', error);
    res.status(500).json({
      success: false,
      error: 'Failed to filter pressure ESRs',
      message: error instanceof Error ? error.message : String(error)
    });
  }
});

export default router;