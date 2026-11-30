# Capstone Viva Preparation — FinWise

## 30-second introduction
"FinWise is a full-stack Smart Expense Tracker. Users can securely register, record income and expenses, set monthly budgets, view category-wise analytics and receive saving suggestions based on their spending history. The frontend communicates with REST APIs built in Node.js and Express, while MongoDB stores user, expense and budget documents. JWT protects private APIs, bcrypt hashes passwords, and Socket.IO sends live updates."

## Common viva questions
**1. What is backend development?**  
It is the server-side part of an application. It handles requests, business logic, authentication and database operations.

**2. Why Node.js?**  
Node.js runs JavaScript outside the browser and is useful for building scalable network applications.

**3. What is Express.js?**  
A Node.js web framework that simplifies routing, middleware and HTTP request/response handling.

**4. Explain CRUD.**  
Create, Read, Update and Delete. FinWise performs these operations on transactions and budgets.

**5. What is MVC?**  
Model represents data, View is the user interface, and Controller handles requests and application logic. In this project, `models/` contains schemas, `routes/` contains API handlers and `public/` contains the view.

**6. SQL vs NoSQL?**  
SQL databases use relational tables and structured schemas. MongoDB is a NoSQL document database that stores BSON documents in collections.

**7. What is Mongoose?**  
An ODM for MongoDB. It provides schemas, models, validation and query helpers.

**8. What is aggregation?**  
A MongoDB pipeline that transforms documents into calculated results. The analytics endpoint uses `$match` and `$group` to calculate monthly totals.

**9. What is middleware?**  
A function that runs during the request-response cycle. `protect` checks the access token before a private route executes.

**10. Why bcrypt?**  
It hashes passwords with a salt and is designed to make password guessing computationally expensive. Passwords are never stored in plain text.

**11. What is JWT?**  
A signed token that carries claims. The server verifies its signature and expiry before allowing access.

**12. Access token vs refresh token?**  
An access token is short-lived and sent to protected APIs. A refresh token is longer-lived and is used to obtain a new access token.

**13. Authentication vs authorization?**  
Authentication verifies who a user is. Authorization checks what that user is allowed to do.

**14. What is RBAC?**  
Role-Based Access Control. This project has `user` and `admin` roles; the admin overview endpoint requires the admin role.

**15. What is EventEmitter?**  
A Node.js event system that lets parts of an application emit and listen for named events. FinWise emits events when transactions are created and budget warnings occur.

**16. What is WebSocket? How is Socket.IO used?**  
WebSocket enables two-way real-time communication. Socket.IO provides an event-based layer; FinWise sends transaction and budget updates to the logged-in user's room.

**17. What is dotenv?**  
It loads configuration values from `.env` into `process.env`, keeping secrets and environment-specific settings out of source code.

**18. Is the insight engine a real generative AI model?**  
No. It is a rule-based smart analytics engine. It calculates category shares, average transaction size and budget usage, then generates contextual suggestions. A generative AI API could be integrated later.

## Demo checklist
- [ ] Start MongoDB / confirm Atlas connection
- [ ] Run `npm install` and `npm run dev`
- [ ] Register and log in
- [ ] Add income and multiple categories of expenses
- [ ] Set monthly budget
- [ ] Show chart and insights
- [ ] Demonstrate edit/delete
- [ ] Explain API routes, models, middleware, JWT and Socket.IO
