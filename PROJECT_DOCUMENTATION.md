# Samaaj Setu - Comprehensive Project Documentation

## Overview
Samaaj Setu is a comprehensive civic engagement platform that enables citizens to report issues, track their resolution, and participate in community governance. The platform features a React TypeScript frontend with a Node.js/Express backend, supporting multilingual interfaces, real-time IoT integration, AI-powered assistance, and gamification elements.

---

## Frontend Structure (`/src`)

### Core Application Files

#### `main.tsx`
- **Purpose**: React application entry point and root renderer
- **Functionality**:
  - Imports React's `StrictMode` for development warnings and checks
  - Creates the root DOM element using React 18's `createRoot` API
  - Renders the main `App` component wrapped in `StrictMode`
  - Imports global CSS styles from `index.css`
- **Key Features**:
  - Uses React 18's concurrent features
  - Enables strict mode for better development experience
  - Single point of application initialization
- **Dependencies**: React DOM, App component, global styles
- **Code Structure**: Simple 11-line file focusing on clean application bootstrap

#### `App.tsx`
- **Purpose**: Main application component with comprehensive routing and global state management
- **Functionality**:
  - **Routing System**: Implements React Router with 20+ routes including protected and role-based routes
  - **Authentication Flow**: Manages user authentication state with persistent storage
  - **Theme Management**: Handles light/dark theme switching with CSS class manipulation
  - **Global Layout**: Provides consistent layout with Navbar and ParticleBackground
  - **Toast Notifications**: Configures react-hot-toast with custom styling
- **Route Categories**:
  - **Public Routes**: Home (`/`), Analytics (`/analytics`), Login (`/login`), Transparency (`/transparency`)
  - **Citizen Routes**: Report (`/report`), Dashboard (`/dashboard`), Community (`/community`), AI Chat (`/ai-chat`), Map (`/map`), Leaderboard (`/leaderboard`)
  - **Staff Routes**: Staff Dashboard, Assignments, Ward Management, IoT Dashboard, SLA Dashboard, Analytics Center
  - **Protected Routes**: Profile page with authentication requirement
- **Security Features**:
  - Role-based route protection using `RoleRoute` component
  - Authentication state persistence with localStorage
  - Secure route access based on user roles (citizen, municipal_staff, department_head, super_admin)
- **Performance Optimizations**:
  - Conditional app initialization based on stored authentication state
  - Theme persistence and smooth transitions
  - Efficient re-rendering with proper state management
- **Styling Features**:
  - Dynamic theme application with CSS classes
  - Gradient backgrounds with smooth transitions
  - Glass-morphism effects for toast notifications
  - Responsive design considerations

#### `index.css`
- **Purpose**: Global stylesheet with Tailwind CSS configuration and custom styling
- **Functionality**:
  - **Tailwind CSS Integration**: Imports Tailwind's base, components, and utilities
  - **Custom CSS Variables**: Defines color schemes for light/dark themes
  - **Global Styles**: Sets up base typography, scrollbar styling, and animations
  - **Component Overrides**: Custom styles for third-party components
- **Key Features**:
  - Dark/light theme support with CSS custom properties
  - Smooth scrolling and transition animations
  - Custom scrollbar styling for better UX
  - Glass-morphism effect utilities
  - Responsive typography scaling
- **Dependencies**: Tailwind CSS, custom fonts, animation libraries

#### `vite-env.d.ts`
- **Purpose**: TypeScript environment definitions for Vite build tool
- **Functionality**:
  - Provides type definitions for Vite-specific imports and features
  - Enables proper TypeScript support for Samaaj Setu project modules.
  - Defines module declarations for non-TypeScript files
- **Key Features**:
  - Asset import type safety
  - Vite plugin type definitions
  - Environment variable typing
- **Code Structure**: Simple type declaration file for build tool integration

---

### Pages (`/src/pages`)

#### `Home.tsx`
- **Purpose**: Landing page showcasing platform features and encouraging user engagement
- **Functionality**:
  - **Hero Section**: Dynamic hero with multilingual taglines and call-to-action buttons
  - **Statistics Display**: Real-time counters showing platform impact (issues resolved, active users, etc.)
  - **Feature Showcase**: Grid layout highlighting key platform capabilities
  - **How It Works**: Step-by-step process explanation with animated icons
  - **Testimonials**: User success stories and platform benefits
- **Key Components**:
  - `Hero`: Main banner with animated text and background effects
  - `StatsCounter`: Animated numerical counters with milestone achievements
  - `FeatureGrid`: Interactive feature cards with hover effects
- **Animations**: Framer Motion animations for scroll-triggered reveals and hover interactions
- **Responsive Design**: Mobile-first approach with breakpoint-specific layouts
- **Performance**: Lazy loading for images and optimized animations

#### `Dashboard.tsx`
- **Purpose**: Comprehensive user dashboard providing civic engagement overview and quick access to platform features
- **Functionality**:
  - **Statistics Overview**: Real-time metrics display with animated counters (Total Issues: 1,248, Resolved: 892, In Progress: 234, Active Citizens: 3,567)
  - **Recent Issues Feed**: Live feed of latest civic issues with priority indicators, status badges, and time stamps
  - **Quick Actions Panel**: One-click access to core features (Report Issue, View Map, Leaderboard, Community)
  - **Performance Analytics**: Resolution rate tracking (87.5%) with progress bars and trend indicators
  - **Department Rankings**: Top-performing departments with score visualization
- **Interactive Elements**:
  - Hover animations on stat cards with scale and color transitions
  - Clickable issue items with detailed view options
  - Navigation buttons with smooth page transitions
  - Progress bars with animated fill effects
- **Data Visualization**:
  - Color-coded priority system (Critical: red, High: orange, Medium: yellow, Low: green)
  - Status indicators with semantic colors (Resolved: green, In Progress: blue, Assigned: purple)
  - Trend arrows showing performance changes
- **Responsive Design**: Grid layouts that adapt from 4 columns on desktop to single column on mobile
- **Real-time Updates**: Live data refresh capabilities for dynamic content
- **Accessibility**: ARIA labels, keyboard navigation, and screen reader support

#### `Report.tsx`
- **Purpose**: Comprehensive 5-step issue reporting wizard with advanced multimedia and location capabilities
- **Functionality**:
  - **Step 1 - Issue Category**: Interactive category selection with 8 predefined types (Road Issues, Water Problems, Electricity, Waste Management, Public Safety, Noise Pollution, Environmental, Other)
  - **Step 2 - Location Selection**: 
    - Interactive Leaflet map with click-to-select functionality
    - GPS-based current location detection
    - Address search using OpenStreetMap Nominatim API
    - Smooth map animations with flyTo transitions
    - Real-time coordinate display with 6-decimal precision
  - **Step 3 - Issue Description**:
    - Rich text description input with character validation (minimum 10 characters)
    - Voice recording with real-time transcription using Deepgram/Gemini AI
    - Audio waveform visualization and playback controls
    - Automatic transcript integration into description field
  - **Step 4 - Media Upload**:
    - Drag-and-drop file upload interface
    - Support for images and videos up to 10MB
    - Camera capture for direct photo taking
    - File preview with removal capabilities
    - Progress indicators for upload status
  - **Step 5 - Review & Submit**:
    - Complete issue summary with all collected data
    - Final validation before submission
    - API integration with backend issue creation endpoint
- **Advanced Features**:
  - **Map Integration**: Custom Leaflet components with marker management and smooth animations
  - **Voice Processing**: Real-time audio recording with chunked processing for large files
  - **AI Transcription**: Fallback handling for API failures with user-friendly error messages
  - **Form Validation**: Comprehensive validation at each step with user guidance
  - **Progress Tracking**: Visual step indicator with completion status
- **Technical Implementation**:
  - React hooks for state management across 15+ state variables
  - Custom map components (MapClickHandler, MapController) for enhanced UX
  - MediaRecorder API integration with blob processing
  - Base64 encoding for audio data transmission
  - Error boundary handling for robust user experience
- **User Experience**:
  - Smooth step transitions with Framer Motion animations
  - Toast notifications for user feedback
  - Responsive design optimized for mobile reporting
  - Accessibility features including keyboard navigation
- **API Integration**: RESTful communication with backend for issue submission, including coordinate formatting for MongoDB GeoJSON

#### `Login.tsx`
- **Purpose**: Comprehensive authentication system with dual-mode login/registration and role-based user management
- **Functionality**:
  - **Dual Authentication Modes**: Toggle between login and registration with smooth tab transitions
  - **Multi-User Type Support**: Three distinct user categories (Citizen, Municipal Official, System Admin)
  - **Advanced Form Validation**: Real-time field validation with specific rules:
    - Email: RFC-compliant email validation
    - Phone: Indian mobile number format (10 digits starting with 6-9)
    - Password: Minimum 6 characters with strength indicators
    - Address: Complete address validation (ward, city, state, pincode)
  - **Role-Specific Fields**: Dynamic form fields based on selected user type
  - **Security Features**: Password visibility toggle, form sanitization, CSRF protection
- **User Types & Permissions**:
  - **Citizen**: Basic reporting and community features
  - **Municipal Official**: Issue management, staff dashboard access
  - **System Admin**: Full platform administration capabilities
- **Form Management**:
  - **State Management**: Comprehensive form state with 10+ fields
  - **Error Handling**: Field-specific error messages with user guidance
  - **Data Persistence**: Form data retention during tab switches
  - **Auto-completion**: Browser autocomplete integration for better UX
- **UI/UX Features**:
  - **Glass-morphism Design**: Consistent with platform aesthetic
  - **Responsive Layout**: Mobile-optimized form layouts
  - **Loading States**: Visual feedback during authentication process
  - **Animation Effects**: Smooth transitions using Framer Motion
- **Integration**:
  - **Zustand Store**: Global state management for authentication
  - **React Router**: Navigation handling post-authentication
  - **Toast Notifications**: User feedback for success/error states
  - **Backend API**: RESTful authentication endpoints

#### `Community.tsx`
- **Purpose**: Comprehensive community engagement platform fostering civic participation and social interaction
- **Functionality**:
  - **Community Feed**: Social media-style feed with posts, likes, comments, and sharing capabilities
  - **Event Management**: Community event creation, participation tracking, and calendar integration
  - **Volunteer Coordination**: Volunteer opportunity listings with skill matching and hour tracking
  - **Achievement System**: User accomplishment showcase with impact metrics and recognition
  - **Real-time Interaction**: Live updates, notifications, and social engagement features
- **Core Features**:
  - **Multi-Tab Interface**: Four main sections (Feed, Events, Volunteer, Achievements)
  - **Community Statistics**: Live metrics display (12,847 active citizens, 3,629 issues discussed, 28,450 volunteer hours, 142 events)
  - **Social Interactions**: Like, comment, share functionality with engagement tracking
  - **Content Creation**: Modal-based forms for creating posts, events, volunteer requests, and achievements
- **Feed System**:
  - **Post Types**: Success stories, event announcements, achievement celebrations
  - **Rich Content**: Image support, location tagging, time stamps
  - **Engagement Metrics**: Like counts, comment threads, share tracking
  - **Content Filtering**: Search and filter capabilities by tags, location, type
- **Event Management**:
  - **Event Creation**: Title, description, date/time, location, participant limits
  - **RSVP System**: Attendance tracking and capacity management
  - **Event Categories**: Cleanup drives, awareness campaigns, community meetings
  - **Location Integration**: Map-based event discovery
- **Volunteer System**:
  - **Opportunity Matching**: Skill-based volunteer matching
  - **Time Tracking**: Volunteer hour logging and verification
  - **Difficulty Levels**: Easy, Medium, Advanced volunteer tasks
  - **Point System**: Gamified rewards for volunteer participation
- **Technical Implementation**:
  - **State Management**: Complex state handling with 10+ useState hooks
  - **Performance Optimization**: useMemo and useCallback for expensive operations
  - **Modal Management**: Multiple overlay modals with proper focus management
  - **Data Persistence**: Local state management with potential backend sync
- **User Experience**:
  - **Responsive Design**: Mobile-first approach with touch-friendly interactions
  - **Search & Filter**: Advanced filtering options with real-time search
  - **Accessibility**: ARIA labels, keyboard navigation, screen reader support
  - **Visual Feedback**: Loading states, success animations, error handling

#### `Profile.tsx`
- **Purpose**: Comprehensive user profile management system with gamification, analytics, and personalization features
- **Functionality**:
  - **Profile Information Management**: Complete user profile editing with real-time validation
  - **Achievement System**: Badge collection, progress tracking, and milestone celebrations
  - **Activity Dashboard**: Comprehensive activity history with filtering and analytics
  - **Settings & Preferences**: Customizable user preferences and notification controls
  - **Gamification Elements**: Points, levels, streaks, and community rankings
- **Core Sections**:
  - **Profile Overview**: Avatar, basic info, quick stats, and recent activity summary
  - **Achievements & Badges**: Visual badge collection with progress indicators
  - **Activity History**: Chronological activity feed with filtering options
  - **Settings Panel**: Privacy controls, notification preferences, theme selection
  - **Statistics Dashboard**: Personal analytics and contribution metrics
- **Profile Management**:
  - **Editable Fields**: Name, email, phone, address, bio, profile picture
  - **Validation System**: Real-time field validation with error messaging
  - **Privacy Controls**: Visibility settings for profile information
  - **Avatar System**: Profile picture upload with crop and resize functionality
- **Achievement System**:
  - **Badge Categories**: Reporter, Community Helper, Volunteer, Civic Champion
  - **Progress Tracking**: Visual progress bars for ongoing achievements
  - **Milestone Celebrations**: Animated notifications for new achievements
  - **Social Sharing**: Share achievements with community
- **Activity Tracking**:
  - **Issue Reports**: Complete history of reported issues with status updates
  - **Community Participation**: Comments, likes, shares, and event participation
  - **Volunteer Hours**: Detailed volunteer activity log with verification
  - **Impact Metrics**: Quantified contribution to community improvement
- **Personalization**:
  - **Theme Preferences**: Light/dark mode selection with system sync
  - **Language Settings**: Multi-language support with regional preferences
  - **Notification Controls**: Granular notification preferences
  - **Privacy Settings**: Data sharing and visibility controls
- **Analytics & Insights**:
  - **Personal Dashboard**: Issue resolution rates, community impact scores
  - **Trend Analysis**: Personal activity trends and patterns
  - **Comparison Metrics**: Performance relative to community averages
  - **Goal Setting**: Personal civic engagement goals and tracking
- **Technical Features**:
  - **Form Management**: Complex form handling with validation and error states
  - **Image Processing**: Profile picture upload, crop, and optimization
  - **Data Synchronization**: Real-time sync with backend user data
  - **Performance Optimization**: Lazy loading for activity history and images

#### `Analytics.tsx`
- **Purpose**: Advanced analytics dashboard providing comprehensive insights into civic engagement and government performance
- **Functionality**:
  - **Multi-Dimensional Analytics**: Issue resolution, department performance, geographic trends, and temporal analysis
  - **Interactive Visualizations**: Charts, graphs, heatmaps, and geographic visualizations using Chart.js and Recharts
  - **Real-time Data Processing**: Live data updates with automatic refresh capabilities
  - **Export & Reporting**: Data export in multiple formats (CSV, PDF, Excel) with custom report generation
  - **Comparative Analysis**: Historical comparisons, benchmark analysis, and trend identification
- **Key Metrics & KPIs**:
  - **Resolution Metrics**: Average resolution time, success rates, escalation patterns
  - **Department Performance**: Response times, efficiency ratings, workload distribution
  - **Geographic Analysis**: Issue density mapping, ward-wise performance, hotspot identification
  - **Citizen Engagement**: Participation rates, satisfaction scores, feedback analysis
- **Visualization Components**:
  - **Time Series Charts**: Issue trends over time with multiple data series
  - **Bar Charts**: Department comparisons, category breakdowns, performance rankings
  - **Pie Charts**: Issue distribution by category, status, and priority
  - **Geographic Heatmaps**: Spatial analysis of issue distribution and resolution patterns
  - **Progress Indicators**: Goal achievement tracking and performance gauges
- **Data Filtering & Segmentation**:
  - **Time Range Selection**: Custom date ranges, predefined periods (last 7 days, month, quarter, year)
  - **Category Filters**: Issue types, departments, priority levels, status categories
  - **Geographic Filters**: Ward-wise, district-wise, city-wide analysis
  - **Advanced Filters**: Multi-criteria filtering with logical operators
- **Performance Insights**:
  - **Trend Analysis**: Identifying patterns, seasonal variations, and anomalies
  - **Predictive Analytics**: Forecasting issue volumes and resource requirements
  - **Efficiency Metrics**: Cost per resolution, resource utilization, productivity measures
  - **Satisfaction Analysis**: Citizen feedback trends and sentiment analysis
- **Technical Implementation**:
  - **Chart Libraries**: Integration with Chart.js and Recharts for diverse visualization needs
  - **Data Processing**: Client-side data aggregation and statistical calculations
  - **Performance Optimization**: Lazy loading, data caching, and efficient re-rendering
  - **Responsive Design**: Mobile-optimized charts with touch interactions
- **Export & Sharing**:
  - **Multiple Formats**: CSV, PDF, Excel export with customizable templates
  - **Scheduled Reports**: Automated report generation and distribution
  - **Dashboard Sharing**: Shareable dashboard links with access controls
  - **Print Optimization**: Print-friendly layouts and formatting

#### `AnalyticsCenter.tsx`
- **Purpose**: Advanced analytics with detailed insights
- **Details**:
  - Deep-dive analytics with filtering
  - Comparative analysis tools
  - Predictive insights
  - Custom report generation

#### `Transparency.tsx`
- **Purpose**: Government transparency portal
- **Details**:
  - Budget allocation and utilization data
  - Open data downloads
  - Performance metrics
  - Public accountability information

#### `AIChat.tsx`
- **Purpose**: AI-powered civic assistant
- **Details**:
  - Conversational interface for civic queries
  - Integration with AI services
  - Context-aware responses
  - Multilingual support

#### `IoTDashboard.tsx`
- **Purpose**: IoT device monitoring dashboard
- **Details**:
  - Real-time sensor data display
  - Device status monitoring
  - Environmental metrics
  - Alert management

#### `Leaderboard.tsx`
- **Purpose**: Community leaderboard and gamification
- **Details**:
  - User rankings based on contributions
  - Achievement showcases
  - Competitive elements
  - Reward system integration

#### `CityMap.tsx`
- **Purpose**: Interactive city map with issue visualization
- **Details**:
  - Geographic issue distribution
  - Interactive markers and popups
  - Filtering by category/status
  - Real-time updates

#### Staff Management Pages

#### `StaffDashboard.tsx`
- **Purpose**: Dashboard for government staff members
- **Details**:
  - Issue assignment overview
  - Performance metrics
  - Workload distribution
  - Priority management

#### `StaffAssignments.tsx`
- **Purpose**: Issue assignment and management for staff
- **Details**:
  - Issue list with filtering and search
  - Assignment management
  - Status updates and notes
  - Detailed issue information display
  - Integration with main issues API

#### `StaffNotifications.tsx`
- **Purpose**: Notification center for staff members
- **Details**:
  - Real-time notifications
  - Priority alerts
  - Action items
  - Communication tools

#### `WardManagement.tsx`
- **Purpose**: Ward-level administration interface
- **Details**:
  - Ward-specific issue management
  - Local statistics
  - Resource allocation
  - Community liaison tools

#### `SLADashboard.tsx`
- **Purpose**: Service Level Agreement monitoring
- **Details**:
  - SLA compliance tracking
  - Performance indicators
  - Escalation management
  - Reporting tools

---

### Components (`/src/components`)

#### UI Components (`/src/components/ui`)

#### `GlassCard.tsx`
- **Purpose**: Reusable glass-morphism card component
- **Details**:
  - Consistent styling across the application
  - Hover effects and animations
  - Flexible content container

#### `LoadingSpinner.tsx`
- **Purpose**: Loading indicator component
- **Details**:
  - Animated loading states
  - Customizable size and colors
  - Accessibility features

#### Layout Components (`/src/components/layout`)

#### `Navbar.tsx`
- **Purpose**: Main navigation component
- **Details**:
  - Responsive navigation menu
  - User authentication state handling
  - Language switcher
  - Mobile-friendly hamburger menu

#### 3D Components (`/src/components/3d`)

#### `CityModel.tsx`
- **Purpose**: 3D city visualization using Three.js
- **Details**:
  - Interactive 3D city representation
  - Issue markers in 3D space
  - Camera controls and animations

#### `Globe.tsx`
- **Purpose**: 3D globe component for geographic visualization
- **Details**:
  - Interactive globe with issue data
  - Smooth animations and transitions
  - Geographic data integration

#### `ParticleSystem.tsx`
- **Purpose**: Particle effects for visual enhancement
- **Details**:
  - Dynamic particle animations
  - Performance-optimized rendering
  - Customizable effects

#### AI Components (`/src/components/ai`)

#### `AIChat.tsx`
- **Purpose**: AI chat interface component
- **Details**:
  - Real-time chat functionality
  - Message history management
  - Typing indicators
  - File attachment support

#### `VoiceRecorder.tsx`
- **Purpose**: Voice recording component with transcription
- **Details**:
  - Audio recording functionality
  - Real-time transcription
  - Waveform visualization
  - Audio playback controls

#### Authentication Components (`/src/components/auth`)

#### `LoginForm.tsx`
- **Purpose**: Login form component
- **Details**:
  - Form validation
  - Error handling
  - Social login integration
  - Remember me functionality

#### `RegisterForm.tsx`
- **Purpose**: User registration form
- **Details**:
  - Multi-step registration
  - Email verification
  - Terms and conditions
  - Profile setup

#### Other Component Categories

#### Effects (`/src/components/effects`)
- **Purpose**: Visual effects and animations
- **Details**: Particle systems, transitions, and interactive elements

#### Gamification (`/src/components/gamification`)
- **Purpose**: Gamification elements
- **Details**: Achievement badges, progress bars, leaderboards

#### IoT (`/src/components/iot`)
- **Purpose**: IoT-related UI components
- **Details**: Sensor displays, device controls, data visualizations

#### Sections (`/src/components/sections`)
- **Purpose**: Page section components
- **Details**: Hero sections, feature showcases, testimonials

---

### Utilities (`/src/utils`)

#### `api.ts`
- **Purpose**: API client and HTTP utilities
- **Details**:
  - Centralized API configuration
  - Request/response interceptors
  - Error handling
  - Authentication token management
  - Base URL configuration for backend communication

#### `i18n.ts`
- **Purpose**: Internationalization and localization
- **Details**:
  - Multi-language support (10+ languages)
  - Translation management
  - Language switching functionality
  - Localized content for all UI elements
  - Regional formatting

---

### State Management (`/src/store`)

#### `useStore.ts`
- **Purpose**: Global state management using Zustand
- **Details**:
  - User authentication state
  - Application settings
  - UI state management
  - Persistent storage integration
  - Type-safe state updates

---

## Backend Structure (`/backend`)

### Core Server Files

#### `server.js`
- **Purpose**: Main Express server configuration
- **Details**:
  - Express app initialization
  - Middleware setup (CORS, compression, security)
  - Route registration
  - Socket.io integration for real-time features
  - Error handling middleware
  - Database connection management
  - Server startup and port configuration

#### `package.json`
- **Purpose**: Backend dependencies and scripts
- **Details**:
  - Node.js dependencies (Express, MongoDB, Socket.io, etc.)
  - Development and production scripts
  - Environment configuration
  - Version management

---

### Configuration (`/backend/config`)

#### `database.js`
- **Purpose**: MongoDB database connection configuration
- **Details**:
  - MongoDB connection string management
  - Connection options and pooling
  - Error handling for database connections
  - Environment-specific configurations

---

### Models (`/backend/models`)

#### `User.js`
- **Purpose**: User data model and schema
- **Details**:
  - User authentication fields
  - Profile information
  - Role-based permissions
  - Password hashing and validation
  - User preferences and settings

#### `Issue.js`
- **Purpose**: Civic issue data model
- **Details**:
  - Issue categorization and severity
  - Location data (coordinates, address)
  - Status tracking and timeline
  - Media attachments
  - Assignment and resolution tracking

#### `Analytics.js`
- **Purpose**: Analytics and metrics data model
- **Details**:
  - Performance metrics storage
  - Statistical data aggregation
  - Time-series data management
  - Report generation support

#### `IoTDevice.js`
- **Purpose**: IoT device management model
- **Details**:
  - Device registration and authentication
  - Sensor data storage
  - Device status and health monitoring
  - Configuration management

---

### Routes (`/backend/routes`)

#### `auth.js`
- **Purpose**: Authentication and authorization routes
- **Details**:
  - User registration and login endpoints
  - JWT token management
  - Password reset functionality
  - Role-based access control
  - Session management

#### `issues.js`
- **Purpose**: Issue management API endpoints
- **Details**:
  - CRUD operations for civic issues
  - Issue filtering and search
  - Status updates and assignments
  - Media upload handling
  - Geographic queries

#### `analytics.js`
- **Purpose**: Analytics and reporting endpoints
- **Details**:
  - Statistical data retrieval
  - Performance metrics calculation
  - Report generation
  - Data export functionality

#### `ai.js`
- **Purpose**: AI service integration endpoints
- **Details**:
  - AI chat functionality
  - Natural language processing
  - Automated issue categorization
  - Sentiment analysis

#### `transcribe.js`
- **Purpose**: Audio transcription service
- **Details**:
  - Deepgram API integration
  - Audio file processing
  - Speech-to-text conversion
  - Multilingual transcription support
  - Fallback handling for API failures

#### `iot.js`
- **Purpose**: IoT device communication endpoints
- **Details**:
  - Device data ingestion
  - Real-time sensor readings
  - Device management
  - Alert generation

#### `gamification.js`
- **Purpose**: Gamification system endpoints
- **Details**:
  - Point calculation and tracking
  - Achievement management
  - Leaderboard generation
  - Reward distribution

#### `users.js`
- **Purpose**: User management endpoints
- **Details**:
  - User profile operations
  - Preference management
  - Activity tracking
  - Social features

#### `staff.js` / `staffRoutes.js`
- **Purpose**: Staff-specific functionality
- **Details**:
  - Staff dashboard data
  - Issue assignment management
  - Performance tracking
  - Administrative tools

---

### Middleware (`/backend/middleware`)

#### `auth.js`
- **Purpose**: Authentication middleware
- **Details**:
  - JWT token verification
  - Route protection
  - Role-based access control
  - API rate limiting
  - User session management

#### `errorHandler.js`
- **Purpose**: Global error handling middleware
- **Details**:
  - Centralized error processing
  - Error logging and monitoring
  - User-friendly error responses
  - Development vs production error handling

#### `upload.js`
- **Purpose**: File upload handling middleware
- **Details**:
  - Multer configuration for file uploads
  - File type validation
  - Size limits and security checks
  - Cloud storage integration (Cloudinary)

---

### Utilities (`/backend/utils`)

#### `notifications.js`
- **Purpose**: Notification system utilities
- **Details**:
  - Email notification sending
  - SMS integration
  - Push notification handling
  - Notification templates
  - Delivery tracking

#### `aiIntegration.js`
- **Purpose**: AI service integration utilities
- **Details**:
  - External AI API communication
  - Response processing and formatting
  - Error handling for AI services
  - Caching and optimization

---

## MQTT Implementation (`/mqtt-implementation`)

### Backend (`/mqtt-implementation/backend`)

#### `mqtt_subscriber.js`
- **Purpose**: MQTT message subscription and processing
- **Details**:
  - IoT device message handling
  - Real-time data processing
  - Database integration
  - Alert generation

#### `alert_processor.js`
- **Purpose**: Alert processing and notification system
- **Details**:
  - Threshold monitoring
  - Alert prioritization
  - Notification dispatch
  - Escalation handling

### Broker Configuration (`/mqtt-implementation/broker`)

#### `mosquitto.conf`
- **Purpose**: MQTT broker configuration
- **Details**:
  - Connection settings
  - Security configuration
  - Performance tuning
  - Logging setup

#### `acl.conf`
- **Purpose**: Access control list for MQTT broker
- **Details**:
  - User permissions
  - Topic access control
  - Security policies

#### `setup-broker.sh`
- **Purpose**: Broker setup automation script
- **Details**:
  - Installation automation
  - Configuration deployment
  - Service management

### Client Implementations (`/mqtt-implementation/clients`)

#### Simulator (`/mqtt-implementation/clients/simulator`)
- **Purpose**: IoT device simulation for testing
- **Details**:
  - Mock sensor data generation
  - Testing scenarios
  - Load testing capabilities

#### ESP32 (`/mqtt-implementation/clients/esp32`)
- **Purpose**: ESP32 microcontroller integration
- **Details**:
  - Hardware interface code
  - Sensor reading and transmission
  - Power management
  - Connectivity handling

### Security (`/mqtt-implementation/security`)

#### `generate_certificates.py`
- **Purpose**: SSL/TLS certificate generation
- **Details**:
  - Certificate authority setup
  - Client certificate generation
  - Security key management

#### `README.md`
- **Purpose**: Security implementation documentation
- **Details**:
  - Security best practices
  - Certificate management guide
  - Troubleshooting information

### Tools (`/mqtt-implementation/tools`)

#### `mqtt_cli.py`
- **Purpose**: Command-line MQTT client for testing
- **Details**:
  - Message publishing and subscription
  - Connection testing
  - Debugging utilities

---

## Scripts (`/scripts`)

#### `generate_device_certificates.py`
- **Purpose**: Device certificate generation utility
- **Details**:
  - Automated certificate creation
  - Device registration
  - Security key distribution

---

## Configuration Files

### Frontend Configuration

#### `package.json`
- **Purpose**: Frontend dependencies and build configuration
- **Details**:
  - React and TypeScript dependencies
  - Build scripts and development tools
  - Vite configuration
  - ESLint and Tailwind CSS setup

#### `vite.config.ts`
- **Purpose**: Vite build tool configuration
- **Details**:
  - Build optimization settings
  - Plugin configuration
  - Development server setup
  - Asset handling

#### `tailwind.config.js`
- **Purpose**: Tailwind CSS configuration
- **Details**:
  - Custom theme configuration
  - Color palette and typography
  - Responsive breakpoints
  - Plugin integrations

#### `tsconfig.json` / `tsconfig.app.json` / `tsconfig.node.json`
- **Purpose**: TypeScript compiler configuration
- **Details**:
  - Type checking rules
  - Module resolution
  - Build targets
  - Path mapping

#### `eslint.config.js`
- **Purpose**: Code linting configuration
- **Details**:
  - Code quality rules
  - Style guidelines
  - Error detection
  - Best practices enforcement

#### `postcss.config.js`
- **Purpose**: PostCSS processing configuration
- **Details**:
  - CSS transformation rules
  - Autoprefixer setup
  - Optimization settings

### Root Level Files

#### `index.html`
- **Purpose**: Main HTML template
- **Details**:
  - Application shell
  - Meta tags and SEO
  - Script and style loading
  - Progressive Web App configuration

#### `README.md`
- **Purpose**: Project overview and setup instructions
- **Details**:
  - Installation guide
  - Development workflow
  - Feature overview
  - Contributing guidelines

#### `DEPLOYMENT.md`
- **Purpose**: Deployment instructions and configuration
- **Details**:
  - Production deployment steps
  - Environment configuration
  - Server setup requirements
  - CI/CD pipeline information

#### `iot-intigration.md`
- **Purpose**: IoT integration documentation
- **Details**:
  - IoT architecture overview
  - Device integration guide
  - Protocol specifications
  - Troubleshooting information

#### `problem statement.txt`
- **Purpose**: Original problem statement and requirements
- **Details**:
  - Project objectives
  - Technical requirements
  - Success criteria
  - Constraints and limitations

#### `.gitignore`
- **Purpose**: Git version control exclusions
- **Details**:
  - Node modules exclusion
  - Build artifacts
  - Environment files
  - IDE-specific files

---

## Key Features and Integrations

### Multilingual Support
- 10+ language support including Hindi, Bengali, Telugu, Tamil, Marathi, Gujarati, Kannada, Malayalam, Punjabi
- Dynamic language switching
- Localized content and formatting

### Real-time Features
- Socket.io integration for live updates
- Real-time notifications
- Live chat functionality
- IoT sensor data streaming

### AI Integration
- Gemini AI for chat assistance
- Deepgram for voice transcription
- Automated issue categorization
- Sentiment analysis

### Security Features
- JWT-based authentication
- Role-based access control
- API rate limiting
- File upload validation
- HTTPS/SSL support

### Performance Optimizations
- Code splitting and lazy loading
- Image optimization
- Caching strategies
- Database indexing
- CDN integration

### Mobile Responsiveness
- Progressive Web App (PWA) features
- Touch-friendly interfaces
- Offline functionality
- Push notifications

This documentation provides a comprehensive overview of the Samaaj Setu platform architecture, detailing the purpose and functionality of each component in both frontend and backend systems.
