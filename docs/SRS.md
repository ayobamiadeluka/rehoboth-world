# Software Requirements Specification (SRS)
## Rechobothworld Limited Learning and Business Platform
**Version:** 1.0 | **Status:** Draft for client approval

## 1. Purpose
Build a dynamic learning management and business information platform for Rechobothworld Limited. Administrators manage courses and content. Students purchase or subscribe to courses, learn through modules, complete assessments and projects, and qualify for certificates. The platform also publishes consultancy content and verified opportunities.

## 2. Roles
- **Administrator:** Manages courses, modules, lessons, assessments, assignments, grading, students, payments, subscriptions, certificates, blog, YouTube content and approved opportunities.
- **Student:** Purchases courses/subscriptions, studies, tracks progress, takes tests/exams, submits/resubmits projects, downloads eligible certificates and applies for opportunities.

## 3. Public website
- Home, About, Courses, Blog/Insights, Consultancy, YouTube/video area, Contact.
- Responsive layout and Rechobothworld Limited branding (gold and purple; official logo pending).

## 4. Course management
- Dynamic course creation, editing, publishing, archiving and deletion.
- Course fields include title, description, thumbnail, price and access duration.
- Courses contain ordered modules and lessons.
- Lessons may contain video links, text and downloadable learning resources.
- Admin can manage all course content without code changes.

## 5. Learning and assessment
- Quick tests after lessons.
- Separate module examinations, primarily objective questions.
- Timed exams; no camera or facial monitoring.
- Automatic marking for objective questions.
- Milestone projects, assignments and portfolio submissions.
- Admin reviews work, grades and gives feedback.
- Students can resubmit after feedback.
- Assessment categories contribute to a cumulative course score.
- Certificate threshold: 70% for all courses.
- Assessment weights and detailed grading policy require client confirmation.

## 6. Certificates
- Generate downloadable PDF certificates after the student meets the 70% threshold.
- Certificate includes student name, course, issue date and unique verification code.
- Public verification page allows organisations to check authenticity.
- Confirm whether all required activities must be submitted/completed even if score reaches 70%.

## 7. Payments and access
- Paystack integration.
- Individual course purchases and subscription plans.
- Admin configures course access duration.
- Record transaction references and payment states.
- Server-side payment verification required before granting access.
- Subscription billing model and exact plans/prices require confirmation.
- Currency, refunds, receipts and renewal policy require confirmation.

## 8. Student progress
- Enrolled courses, module/lesson completion, scores, project status, course expiry, subscription state and certificate eligibility.
- Save progress and support returning to a course.

## 9. Opportunities
- Admin-only publishing; companies cannot publish directly.
- Admin publishes verified jobs, internships and collaboration opportunities.
- Students browse, apply and track application status.
- Commission arrangements remain personal agreements outside the platform.

## 10. Security and quality
- Secure authentication and role-based access.
- Protect student data and private course materials.
- Supabase Row Level Security policies for all private tables.
- Secure file uploads and storage access.
- Paystack secret key server-side only.
- Responsive, maintainable and scalable architecture.
- Backups, monitoring and recovery procedures.

## 11. Open decisions
- Course access durations and expiry/renewal behaviour.
- Subscription plans, included courses, billing interval and renewal rules.
- Assessment weight percentages and retake limits.
- Whether certificate requires all required activities in addition to 70%.
- Exam question randomisation and attempt policy.
- Accepted project file types, size limits and deadlines.
- Notification channels.
- Opportunity application review workflow.
- Domain, hosting budget, delivery timeline and support arrangements.
