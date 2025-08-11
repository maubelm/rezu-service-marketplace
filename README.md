# ServiceConnect - Service Marketplace Prototype

A comprehensive web-based prototype for a service marketplace platform that connects customers with professional service providers.

## Features

### For Customers (Requesters)
- **Secure Registration & Login**: Two-step verification with email/phone
- **Service Request Posting**: Create detailed service requests with requirements
- **Professional Discovery**: Browse and search for available service providers
- **Map Integration**: Visual map interface for finding nearby professionals
- **Real-time Tracking**: Track service provider location and arrival times
- **Application Management**: Review and select from provider applications

### For Professionals (Providers)
- **Professional Profiles**: Detailed profiles with work history, skills, and photos
- **Job Browsing**: View and apply to available service requests
- **Application Tracking**: Monitor application status and responses
- **Real-time Notifications**: Instant updates on new job opportunities

### Admin Dashboard
- **User Management**: Monitor and manage all registered users
- **Job Monitoring**: Oversee all service requests and their status
- **Analytics & Reports**: Platform usage insights and statistics
- **System Configuration**: Manage platform settings and parameters

## Technology Stack

- **Backend**: Node.js with Express.js
- **Real-time Communication**: Socket.IO for live updates
- **Authentication**: JWT tokens with bcrypt password hashing
- **File Upload**: Multer for profile photo uploads
- **Frontend**: Vanilla HTML, CSS, and JavaScript
- **Styling**: Custom CSS with responsive design

## Installation & Setup

1. **Clone or navigate to the project directory**:
   ```bash
   cd /Users/mauriciobeltran/CascadeProjects/service-marketplace-prototype
   ```

2. **Install dependencies**:
   ```bash
   npm install
   ```

3. **Start the development server**:
   ```bash
   npm run dev
   ```
   Or for production:
   ```bash
   npm start
   ```

4. **Access the application**:
   - Main page: http://localhost:3000
   - Customer interface: http://localhost:3000/requester
   - Professional interface: http://localhost:3000/provider
   - Admin dashboard: http://localhost:3000/admin

## Project Structure

```
service-marketplace-prototype/
├── server.js                 # Main server file
├── package.json              # Dependencies and scripts
├── public/                   # Static files
│   ├── index.html           # Landing page
│   ├── requester.html       # Customer interface
│   ├── provider.html        # Professional interface
│   ├── admin.html           # Admin dashboard
│   ├── css/
│   │   └── style.css        # Main stylesheet
│   └── js/
│       ├── requester.js     # Customer functionality
│       ├── provider.js      # Professional functionality
│       └── admin.js         # Admin functionality
├── uploads/                  # User uploaded files
└── README.md                # This file
```

## Key Features Implemented

### Authentication System
- User registration with email/phone verification
- Secure login with JWT tokens
- Two-step verification process
- Role-based access (customer/provider/admin)

### Service Request Management
- Create detailed service requests
- Browse available jobs by category
- Apply to jobs with professional profiles
- Track application status

### Real-time Features
- Live notifications for new jobs and applications
- Socket.IO integration for instant updates
- Real-time job status updates

### File Upload System
- Profile photo upload for professionals
- Secure file storage and serving
- Image validation and processing

## Demo Data

The prototype includes mock data for demonstration:
- Sample users (customers and providers)
- Example service requests
- Mock admin statistics

## Future Enhancements

This prototype serves as a foundation for the full mobile application. Planned enhancements include:

1. **Mobile App Development**: React Native apps for iOS and Android
2. **Google Maps Integration**: Real-time location tracking and navigation
3. **Payment Processing**: Secure payment system integration
4. **Advanced Matching**: AI-powered provider-customer matching
5. **Rating & Review System**: User feedback and rating mechanisms
6. **Push Notifications**: Mobile push notification system
7. **Advanced Analytics**: Comprehensive reporting and insights

## Development Notes

- The application uses in-memory storage for demonstration purposes
- In production, implement proper database integration (PostgreSQL, MongoDB, etc.)
- Add proper error handling and validation
- Implement comprehensive testing suite
- Add security measures for production deployment

## API Endpoints

### Authentication
- `POST /api/register` - User registration
- `POST /api/verify` - Account verification
- `POST /api/login` - User login

### Profile Management
- `POST /api/profile` - Update user profile

### Job Management
- `GET /api/jobs` - Get jobs (filtered by user type)
- `POST /api/jobs` - Create new job
- `POST /api/jobs/:id/apply` - Apply to job

### Provider Discovery
- `GET /api/providers` - Get all verified providers

## Contributing

This is a prototype for demonstration purposes. For the full production version, consider:
- Implementing proper database models
- Adding comprehensive error handling
- Creating automated tests
- Setting up CI/CD pipeline
- Adding monitoring and logging

## License

MIT License - See LICENSE file for details
