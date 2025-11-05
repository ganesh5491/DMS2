# Document Management System (DMS)

## Project Overview
A secure, role-based web application for managing internal SOPs, forms, and revisions with approval workflows across three user roles: Creator (Preparer), Approver (HOD), and Issuer (MR).

## Architecture

### Tech Stack
- **Frontend**: React.js + TypeScript + Tailwind CSS + Shadcn UI
- **Backend**: Node.js + Express.js
- **Database**: PostgreSQL (Neon) via Drizzle ORM
- **Authentication**: Replit Auth (OIDC) with role-based access
- **File Storage**: Local filesystem (uploads directory)

### Database Schema
- **users**: User accounts with role field (creator, approver, issuer)
- **documents**: Document metadata and status tracking
- **documentVersions**: File versions with control copy information
- **activityLogs**: Complete audit trail of all document actions
- **notifications**: User notifications for workflow events
- **sessions**: Session storage for Replit Auth

## User Roles

### Creator (Preparer)
- Create and submit documents for approval
- Upload .docx files with metadata
- View their own submitted documents
- Receive notifications on approval/decline

### Approver (HOD)
- Review pending documents
- Approve or decline with remarks
- Option to share with departments
- View document history

### Issuer (MR)
- Final review and issuance
- Access to all document versions (master copy)
- Issue documents with control copy information
- Comprehensive activity log access

## Document Workflow
1. **Creator** submits document → Status: Pending
2. **Approver** reviews → Status: Approved/Declined
3. If Declined → Returns to Creator with remarks
4. If Approved → **Issuer** can issue
5. **Issuer** issues → Status: Issued (with Control Copy info)

## Key Features

### Implemented
- Replit Auth with role-based access control
- Document creation with file upload (Multer)
- Workflow state transitions (Pending → Approved → Issued)
- Activity logging for all actions
- Notification system for workflow events
- Role-specific dashboards with statistics
- Document list with search and filtering
- Activity log with CSV export capability
- Review/approval modals with remarks

### Design System
- Professional enterprise design following Linear/Notion aesthetics
- Consistent spacing using p-2, p-4, p-6, p-8 scale
- Inter font family for clean readability
- Primary color: Blue (#3B82F6)
- Status badges with semantic colors
- Responsive layout with sidebar navigation
- Dark mode support (not yet implemented)

## Recent Changes (November 4, 2024)
- Implemented complete database schema with relations
- Created all React components for three role types
- Built comprehensive backend API with all endpoints
- Set up Replit Auth integration
- Configured file upload system with Multer
- Implemented notification and activity logging systems

## Known Issues / TODO
- Need to add role assignment workflow for new users (currently defaults to "creator")
- Excel export uses CSV format (should upgrade to xlsx library in future)
- Document file preview/download not yet implemented
- Control copy number generation structure in place but needs PDF conversion library
- Email notifications for workflow events (planned for future phase)
- Automated reminders based on due dates (planned for future phase)

## MVP Features Complete
✓ Complete role-based authentication with Replit Auth
✓ Document creation and file upload
✓ Workflow transitions (Pending → Approved → Issued)
✓ Notifications created and routed to appropriate roles
✓ Activity logging for all workflow actions
✓ Role-specific dashboards with real-time statistics
✓ Document search and filtering
✓ Activity log with CSV export
✓ Professional UI following design guidelines

## Development Notes
- Users default to "creator" role on first login
- Role changes require manual database update currently
- File uploads stored in /uploads directory
- Session management via PostgreSQL store
