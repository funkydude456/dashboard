# Maharashtra Water Infrastructure Management Platform

## Overview

A comprehensive platform for managing water infrastructure in Maharashtra, providing intelligent insights into regional water projects. It features real-time water consumption tracking, multi-block scheme management, and AI-powered chatbot assistance. The platform aims to enhance efficiency and decision-making in regional water management through data analysis and advanced monitoring capabilities.

## Recent Changes

### October 10, 2025
- **Historical Export Optimization**: Fixed critical crash issue in village LPCD historical export functionality:
  - Reduced record limit from 100,000 to 50,000 records to prevent memory exhaustion during Excel pivot table creation
  - Added pre-query record counting to warn users about large datasets (warnings at 30k+ and 50k+ records)
  - Improved error handling to check filtered results instead of total query results
  - Added warning when dataset truncation occurs, advising users to narrow filters (region, date range, etc.)
  - Export endpoint now handles large datasets gracefully without crashes
- **Database Schema Fix**: Created missing `scheme_lpcd_data_history` table that was defined in schema but not in database
  - Table stores aggregated scheme-level historical data (automatically populated during CSV/Excel imports)
  - Added proper numeric precision (15,2) for water_value to handle large aggregated values
  - Automatic insertion mechanism confirmed working at lines 1274-1318 in water-scheme-routes.ts

### October 9, 2025
- **Advanced Query Capabilities**: Implemented comprehensive advanced query system with three powerful new features:
  - **Multi-Condition Queries (AND/OR Logic)**: Chatbot can now handle complex queries like "Show villages with low chlorine AND high pressure in Pune" or "ESRs with optimal chlorine OR optimal pressure"
  - **Correlation Analysis**: Analyze relationships between metrics with queries like "Is there a relationship between pressure and LPCD?" or "Does chlorine level impact water consumption?" - includes statistical correlation coefficients and visual interpretation
  - **Natural Language SQL**: Fallback system converts any complex question into SQL queries automatically, allowing unlimited query flexibility for custom data analysis
  - All existing chatbot functionality preserved - all 40+ existing widgets and keywords continue to work exactly as before
  - New backend routes: `/api/ai/advanced-query`, `/api/ai/correlation-analysis`, enhanced `/api/ai/text-to-sql`
  - New widgets: AdvancedQueryWidget, CorrelationAnalysisWidget, NaturalLanguageSQLWidget

### October 8, 2025
- **Reliable Water Consumption Widget**: Implemented new chatbot widget that identifies villages with reliable water management (ESR consumption ≤200% capacity AND village LPCD >100). Features include:
  - Backend API route (`/api/category-data/reliable-water-consumption`) with JOIN logic between `water_consumption` and `water_scheme_data` tables
  - Widget displays ESR-level data with 7-day water consumption and LPCD values with actual dates
  - Excel export with complete 7-day data showing water consumption, consumption percentage, and LPCD for each ESR
  - Chatbot integration with keywords: "reliable water consumption", "villages with reliable water", "good water management", "reliable consumption"
  - OpenAI intent: `RELIABLE_WATER_CONSUMPTION` for natural language queries
- **Historical Data Query Bug Fix**: Fixed critical bug where chatbot historical queries were accessing rolling 7-day snapshot tables instead of permanent history tables. All three endpoints (`/api/history/water`, `/api/history/chlorine`, `/api/history/pressure`) now correctly query `water_scheme_data_history`, `chlorine_history`, and `pressure_history` tables with proper date filtering. This enables the chatbot to successfully retrieve historical data for any date stored in the history tables.

## User Preferences

Preferred communication style: Simple, everyday language.

## System Architecture

### UI/UX Decisions
- **UI Framework**: Shadcn/ui components with Tailwind CSS.
- **Charts & Visualization**: Custom interactive maps, LPCD filter cards, heatmaps, and circle packing.
- **Color Schemes**: Green, yellow, orange, and red for status indicators and data categorization.
- **Design Approach**: Clear, intuitive dashboards with interactive elements and export capabilities.

### Technical Implementations
- **Frontend**: React 18 with TypeScript (Vite), TanStack Query for state management, and React Hook Form with Zod for forms.
- **Backend**: Node.js with Express.js (TypeScript), RESTful API, Excel/CSV imports (XLSX library), and Express sessions for authentication.
- **Database**: PostgreSQL with Drizzle ORM, comprehensive data models for regions, schemes, villages (including ESR counts and completion status), users, population, and chlorine data.
- **AI Integration**: OpenAI-powered conversational interface for multi-language data queries.
- **Data Import System**: Advanced CSV import with automatic column mapping, intelligent date format parsing, and error handling for water consumption data (29 columns).
- **Authentication**: User authentication with role-based access control and session management.

### Feature Specifications
- **Regional Management**: Summaries and statistics for water infrastructure across regions.
- **Scheme Tracking**: Detailed monitoring of water scheme statuses and completion.
- **Water Consumption**: Village-level ESR consumption tracking in Lakh Liters (LL) with percentage-based capacity analysis and automatic 29-column CSV import.
- **Population Tracking**: Storage and analysis of historical population data.
- **Water Quality**: Tracking of chlorine levels and water quality.
- **Interactive Dashboards**: Comprehensive dashboards for regional overviews, scheme monitoring, LPCD analysis, and geospatial visualization.
- **Data Export**: Export capabilities for various data formats.
- **Communication Status**: Monitoring of communication status for ESR locations, including real-time sensor connectivity.
- **Helpdesk System**: Enhanced helpdesk with status cards, region tracking, email notifications, admin resolution, ticket reopening, and a dashboard URL field for context.

## External Dependencies

- **Database**: PostgreSQL
- **Cloud Database Hosting**: Neon Database
- **AI/NLP**: OpenAI API
- **Translation**: Google Translate
- **Runtime**: Node.js 20+
- **Package Manager**: npm