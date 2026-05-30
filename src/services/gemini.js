import { GoogleGenerativeAI } from '@google/generative-ai';

// Retrieve stored API Key
export const getApiKey = () => {
  return localStorage.getItem('gemini_api_key') || import.meta.env.VITE_GEMINI_API_KEY || '';
};

// Save API Key
export const saveApiKey = (key) => {
  if (key) {
    localStorage.setItem('gemini_api_key', key);
  } else {
    localStorage.removeItem('gemini_api_key');
  }
};

export const isDemoMode = () => {
  return !getApiKey();
};

/**
 * Generates custom interview questions based on the candidate's resume and target role.
 */
export const generateQuestions = async (resumeText, role, jobDescription = '', experienceLevel = 'Junior') => {
  const apiKey = getApiKey();
  
  if (!apiKey) {
    console.log("Gemini Service: Running in Demo Mode (Mock Questions)");
    return getMockQuestions(role, experienceLevel);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ model: 'gemini-1.5-flash' });

    const difficultyPrompt = experienceLevel === 'Junior' 
      ? 'Junior/Beginner level. Focus strictly on fundamental concepts (variables, methods, OOPS principles, objects, exception handling, simple playing with syntax). DO NOT ask about advanced architecture, profiling, concurrent deadlocks, or tuning.'
      : experienceLevel === 'Mid'
      ? 'Mid-Level level. Focus on standard collections, multithreading fundamentals, testing page object models, middleware, and common design patterns.'
      : 'Senior level. Focus on high-throughput architecture, advanced performance tuning, memory profiling, asynchronous frameworks, and concurrency race conditions.';

    const prompt = `
      You are an expert technical interviewer for the role: ${role}.
      Difficulty level: ${experienceLevel}.
      
      CRITICAL DIFFICULTY GUIDELINE:
      ${difficultyPrompt}

      ${jobDescription ? `The target job description is: "${jobDescription}"` : ''}
      
      Here is the candidate's parsed resume text:
      """
      ${resumeText || 'No resume uploaded.'}
      """

      Your task is to generate EXACTLY 10 highly tailored and relevant interview questions.
      Your 10 questions MUST fit this exact distribution:
      - 7 TECHNICAL questions: Covering the specific core concepts of ${role}. For Beginner, keep it strictly to the basic building blocks.
      - 2 SCENARIO questions: Presenting a situation (e.g. debugging a null/undefined value, resolving a conflicting change) and asking how they would solve it.
      - 1 HR/BEHAVIORAL question: Covering team collaboration, handling bug disputes, or personal projects.
      
      CRITICAL: You must return ONLY a raw JSON array of 10 strings. Do not include any markdown styling, no backticks, no "json" label, and no other text. Just the array.
      
      Example output format:
      ["Question 1", "Question 2", "Question 3", "Question 4", "Question 5", "Question 6", "Question 7", "Question 8", "Question 9", "Question 10"]
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    
    const cleanText = text.replace(/^```json\s*/, '').replace(/```$/, '').trim();
    
    try {
      const parsed = JSON.parse(cleanText);
      if (Array.isArray(parsed) && parsed.length >= 5) {
        return parsed.slice(0, 10);
      }
    } catch (err) {
      console.warn("Failed to parse JSON directly, attempting regex cleanup", cleanText);
      const arrayMatch = cleanText.match(/\[\s*".*?"\s*\]/s);
      if (arrayMatch) {
        return JSON.parse(arrayMatch[0]).slice(0, 10);
      }
    }
    
    throw new Error("Could not parse valid question array from Gemini response.");
  } catch (error) {
    console.error("Gemini API Error, falling back to dynamic mock questions:", error);
    return getMockQuestions(role, experienceLevel);
  }
};

/**
 * Evaluates the full interview and generates a comprehensive review dashboard.
 */
export const evaluateInterview = async (questions, userAnswers, resumeText, role) => {
  const apiKey = getApiKey();
  
  if (!apiKey) {
    console.log("Gemini Service: Running in Demo Mode (Mock Feedback)");
    return getMockFeedback(questions, userAnswers, role);
  }

  try {
    const genAI = new GoogleGenerativeAI(apiKey);
    const model = genAI.getGenerativeModel({ 
      model: 'gemini-1.5-flash',
      generationConfig: { responseMimeType: "application/json" }
    });

    const interviewData = questions.map((q, idx) => ({
      index: idx + 1,
      question: q,
      userAnswer: userAnswers[idx] || "(No answer provided or skipped)"
    }));

    const prompt = `
      You are an expert technical interviewer and career coach. Review this completed mock interview of 10 questions for the role of ${role}.
      
      Here is the candidate's resume:
      """
      ${resumeText || 'No resume uploaded.'}
      """

      Here are the questions and the candidate's answers:
      ${JSON.stringify(interviewData, null, 2)}

      Your task is to analyze their performance and output a detailed, comprehensive report in JSON format.
      
      CRITICAL SCORING RULE:
      For each of the 10 questions inside the "reviews" array, you must assign a "score" between 0 and 5.
      - **0 points:** If they did not attempt the question, skipped it, or spoke completely unrelated gibberish.
      - **1 to 5 points:** Based on how satisfactory and related to the topic it is for their targeted level.
      - **Perfect 5/5 score:** If their answer is satisfactory and shows correct level-appropriate understanding (for example, a Beginner naming the OOP pillars and showing basic conceptual knowledge gets a full 5/5).
      
      Return ONLY valid JSON matching this exact structure:
      {
        "subscores": {
          "technical": 88, // estimated percentage (0-100)
          "communication": 82, // estimated percentage (0-100)
          "resumeAlignment": 85 // estimated percentage (0-100)
        },
        "resumeFitInsights": "Provide a comprehensive paragraph analyzing gaps between their resume claims and their actual answers, highlighting keywords they should add or topics they missed.",
        "actionPlan": [
          "Actionable study step 1 based on weaknesses",
          "Actionable study step 2 based on weaknesses",
          "Actionable study step 3 based on weaknesses"
        ],
        "reviews": [
          {
            "question": "The exact question text",
            "userAnswer": "The user's answer text",
            "score": 4, // Integer 0 to 5 strictly evaluated
            "critique": "Detailed positive and constructive feedback on what they did well and what they missed in this answer.",
            "modelAnswer": "A flawless, detailed sample answer showing how an ideal candidate would answer this question perfectly."
          }
          // Include this object for each of the 10 questions
        ]
      }
    `;

    const result = await model.generateContent(prompt);
    const text = result.response.text().trim();
    const parsed = JSON.parse(text);

    // Compute mathematical overall percentage based on sum of 1-5 scores (Max 50 points)
    const totalPoints = parsed.reviews.reduce((sum, r) => sum + r.score, 0);
    parsed.overallScore = Math.round((totalPoints / 50) * 100);

    return parsed;
  } catch (error) {
    console.error("Gemini API Error in evaluateInterview:", error);
    return getMockFeedback(questions, userAnswers, role);
  }
};

// --- MULTI-ROLE MULTI-LEVEL RANDOMIZED QUESTION DATABASE ---

const MOCK_POOLS = {
  "Java Developer": {
    Junior: {
      TECHNICAL: [
        "What are the main principles of Object-Oriented Programming (OOP) in Java, and can you briefly explain them?",
        "What is the difference between a class and an object in Java? How do they relate to each other?",
        "Explain basic exception handling in Java. What is the difference between try-catch, throw, and throws?",
        "In Java, what is the difference between static methods and instance methods? When would you use static?",
        "What is the difference between a String, StringBuilder, and StringBuffer in Java?",
        "What is method overloading vs method overriding? Can you give a quick example of each?",
        "What are the access modifiers in Java (public, private, protected, default) and how do they control visibility?",
        "Explain the difference between primitive data types (like int) and wrapper classes (like Integer) in Java."
      ],
      SCENARIO: [
        "Scenario: You compile your Java program and get a 'NullPointerException' on a line of code. What does this mean, and what is your step-by-step approach to fix it?",
        "Scenario: You want to make a student record system where a Student's Name and Roll Number cannot be modified once created. How would you design a Student class to enforce this?"
      ],
      HR: [
        "Why did you choose Java as your primary programming language, and what features of the language do you enjoy the most?",
        "Tell me about a time you made a mistake in a coding project. How did you identify it, and what did you learn?"
      ]
    },
    Mid: {
      TECHNICAL: [
        "What is the Java Collections Framework? Explain the difference between List, Set, and Map interfaces.",
        "What is the difference between HashMap, LinkedHashMap, and TreeMap? When should you choose TreeMap?",
        "Explain the concept of multithreading in Java. How do you create a thread, and what is the difference between start() and run()?",
        "What is an abstract class and how does it differ from an interface in Java 8+? When would you choose one over the other?",
        "Explain how the Java Garbage Collector works. What is the significance of the Stack vs Heap memory?",
        "What are Generics in Java, and how do they help prevent Runtime TypeCastExceptions?",
        "Explain the purpose of Java 8 Features like Streams and Lambda expressions. How do they improve code readability?"
      ],
      SCENARIO: [
        "Scenario: Your application needs to read config parameters from a file that never changes. How do you implement a thread-safe Singleton pattern in Java to load this config?",
        "Scenario: You are experiencing database locks because multiple users are trying to update the same record at the same time. How do you implement optimistic locking in your Java JPA code?"
      ],
      HR: [
        "Describe a technical challenge you faced while building a Java application. How did you structure your plan to overcome it?",
        "How do you handle a scenario where a code reviewer leaves critical comments on your Java pull request that you disagree with?"
      ]
    },
    Senior: {
      TECHNICAL: [
        "How do you tune JVM performance? Explain memory spaces like Eden, Survivor, Tenured, and Metaspace, and what flags you use to optimize garbage collection.",
        "Explain advanced concurrency in Java. What is the difference between Synchronized blocks, ReentrantLock, and Volatile variables?",
        "How does Java handle memory leaks, and how do you use profiling tools like VisualVM or Eclipse Memory Analyzer (MAT) to trace them?",
        "Explain how Spring Boot manages Bean Lifecycle and Dependency Injection under the hood.",
        "What are the benefits of reactive programming in Java (e.g. WebFlux) over traditional thread-per-request blocking architectures?"
      ],
      SCENARIO: [
        "Scenario: A critical Java microservice in production experiences an OutOfMemoryError (OOM) every 48 hours. The system crashes. Walk me through your diagnostics and troubleshooting plan.",
        "Scenario: You are designing a high-throughput transaction processing consumer in Java that must ingest 50,000 transactions per second from Kafka. How do you design the thread executor pool to prevent bottlenecks?"
      ],
      HR: [
        "As a Senior Developer, how do you mentor junior developers in Java best practices, and how do you advocate for technical debt refactoring to business stakeholders?",
        "Tell me about a time you had to make a critical architectural decision in Java (e.g., choosing a framework or system structure). What were the trade-offs?"
      ]
    }
  },
  "Python Developer": {
    Junior: {
      TECHNICAL: [
        "What are the built-in sequence datatypes in Python? What is the difference between a list and a tuple?",
        "Explain the significance of indentation and whitespace in Python. How does Python define code blocks?",
        "What are the four pillars of Object-Oriented Programming (OOP) and how do you write a simple class in Python?",
        "Explain basic exception handling in Python. How do you write a try-except block, and what is 'finally' used for?",
        "What is a dictionary in Python, and how do you access, add, and remove its key-value pairs?",
        "What is the difference between standard division (/) and floor division (//) in Python?",
        "Explain standard string formatting in Python. What are f-strings and how do you use them?",
        "In Python, what is the difference between local variables and global variables? What is the global keyword?"
      ],
      SCENARIO: [
        "Scenario: You run a Python script and get a 'KeyError' while looking up a user in a dictionary. What does this mean, and how do you fix or prevent this error?",
        "Scenario: You want to read a list of student scores and print only the scores that are 75 or higher. Write a simple Python function using a loop to accomplish this."
      ],
      HR: [
        "Why did you choose Python for software development, and what makes Python's coding style (Zen of Python) attractive to you?",
        "Tell me about a coding project you built in Python. What was its main feature, and what part of it are you most proud of?"
      ]
    },
    Mid: {
      TECHNICAL: [
        "What is a list comprehension in Python? Can you write a quick example that squares even numbers from a list?",
        "Explain the difference between a generator and an iterator in Python. What does the 'yield' keyword do?",
        "What is a decorator in Python, and how do you write one to measure a function's execution time?",
        "Explain Python's GIL (Global Interpreter Lock). How does it affect CPU-bound and IO-bound multithreaded programs?",
        "What is the difference between a shallow copy and a deep copy in Python? Which module do you use to implement them?",
        "Explain how Python manages memory under the hood (reference counting and garbage collection).",
        "What is the difference between args and kwargs in Python function definitions? When would you use them?"
      ],
      SCENARIO: [
        "Scenario: You need to parse a large 5GB CSV log file on a server with only 1GB of RAM. How do you use Python generators to process this data without triggering an Out of Memory crash?",
        "Scenario: You want to ensure that a file descriptor or database connection is closed safely even if an exception occurs. How do you implement this using the 'with' context manager?"
      ],
      HR: [
        "Describe a complex bug you resolved in a Python application. What debugging modules (e.g. pdb, logs) did you use to trace it?",
        "How do you ensure your Python code complies with industry-standard style guides like PEP 8?"
      ]
    },
    Senior: {
      TECHNICAL: [
        "Explain metaprogramming in Python. What is a metaclass, and how does it differ from a standard class decorator?",
        "What are descriptors in Python? How do __get__, __set__, and __delete__ methods work, and how does @property use them?",
        "Explain advanced asynchronous programming in Python. How does the asyncio event loop coordinate task scheduling?",
        "How do you trace and profile memory leaks in Python? Walk me through using tools like objgraph or memory_profiler.",
        "What are the core differences between multiprocessing and multithreading in Python, and how do you bypass the GIL for highly CPU-intensive calculations?"
      ],
      SCENARIO: [
        "Scenario: A production Python Django API's latency spikes from 200ms to 9 seconds when under moderate load. Walk me through your step-by-step performance profiling and database optimization checklist.",
        "Scenario: You are designing a high-speed web scraper in Python that must harvest pages from 10,000 domains concurrently. How do you structure the async tasks to prevent socket exhaustion and rate-limit blocks?"
      ],
      HR: [
        "As a Senior Python Developer, how do you balance writing rapid, pythonic code against long-term architectural readability and type-hint safety in enterprise teams?",
        "Tell me about a time you had to migrate a Python 2 system or a highly legacy Python 3 pipeline. What was your strategy for testing and validation?"
      ]
    }
  },
  "Frontend Developer": {
    Junior: {
      TECHNICAL: [
        "What is a React functional component? How does it differ from standard HTML layout rendering?",
        "What are props in React, and how do you pass data from a parent component down to a child component?",
        "What is state in React? Why should you use the useState hook instead of standard local variables to update the UI?",
        "Explain standard lists rendering in React. Why is it crucial to provide a unique 'key' prop to each item?",
        "What is the difference between standard OOPS (object-oriented) patterns and the functional programming style of React hooks?",
        "How do you handle user events (like button clicks) in React? Can you give a quick code example?",
        "What is conditional rendering in React, and how do you use the ternary operator to render components dynamically?",
        "Explain the purpose of standard CSS classes and inline styles inside React (className vs style)."
      ],
      SCENARIO: [
        "Scenario: You update a state variable in a React event handler, but when you immediately console.log the state on the next line, it prints the OLD value. Why does this happen, and how do you handle it?",
        "Scenario: You want to build a simple interactive counter component that goes up by 1 when a button is clicked and down by 1 when another button is clicked. Walk me through the state and event handlers."
      ],
      HR: [
        "What got you interested in building user interfaces with React, and how do you practice building interactive layouts?",
        "Tell me about a web page or dashboard component you built. What was the most challenging part, and how did you resolve it?"
      ]
    },
    Mid: {
      TECHNICAL: [
        "Explain the purpose and dependencies array of the useEffect hook. How do you clean up side effects (like intervals)?",
        "What is the difference between useMemo and useCallback? In what scenario is it actually beneficial to useCallback?",
        "What is state props drilling in React, and what are the standard ways (like Context API or custom stores) to solve it?",
        "What is the difference between controlled and uncontrolled inputs in React forms?",
        "How does React's Virtual DOM reconciliation and diffing algorithm optimize UI repaints under the hood?",
        "What are React Portals, and when would you explicitly choose to use a Portal (e.g. for modal dialogs)?",
        "Explain how you handle asynchronous API calls inside a React component. How do you prevent memory leaks on unmounted components?"
      ],
      SCENARIO: [
        "Scenario: You are building a dropdown search input in React. Every keypress triggers an API query, resulting in slow renders and network flooding. How do you implement debouncing to optimize this?",
        "Scenario: A card list component in your React app re-renders completely every time a single checkbox inside one card is toggled. How do you optimize this using React.memo?"
      ],
      HR: [
        "How do you ensure your React components are highly reusable and accessible to screen readers (WCAG compliance)?",
        "Describe a team debate regarding frontend tools or styles. How did you compromise to keep the build unified?"
      ]
    },
    Senior: {
      TECHNICAL: [
        "Explain Server-Side Rendering (SSR) vs Server Components (RSC) in Next.js. What are the build and runtime differences?",
        "How do you configure dynamic module code-splitting (React.lazy, dynamic import) to optimize core web vitals like LCP?",
        "Explain advanced react store architectures: when would you choose Zustand/Jotai vs Redux Toolkit vs dispatch context grids?",
        "How does React 18 Concurrent Rendering (useTransition, useDeferredValue) help keep interfaces responsive during heavy computations?",
        "How do you secure React client-side routing and token vaults against XSS injections and state spoofing?"
      ],
      SCENARIO: [
        "Scenario: A massive dashboard rendering 100 graphical panels runs slowly when user inputs update a global state store. Walk me through your system profiling and optimization plan to isolate renders.",
        "Scenario: You are designing a white-labeled reusable component library for an enterprise company. How do you structure the design tokens, theme providers, and tree-shaking exports?"
      ],
      HR: [
        "How do you govern code standards (linters, pre-commit pipelines, semantic versioning) in a large frontend team, and how do you prioritize tech debt?",
        "Tell me about a time you led a major migration of a production react application (e.g., class components to functional hooks). How did you minimize shipping risks?"
      ]
    }
  },
  "Backend Developer": {
    Junior: {
      TECHNICAL: [
        "What is Node.js, and how does it allow Javascript to run outside of web browsers?",
        "What is the difference between asynchronous (non-blocking) and synchronous (blocking) execution in backend systems?",
        "Explain the purpose of built-in Node modules like 'fs' (File System) and 'path'.",
        "How do you set up a simple HTTP server in Node.js, and how does it listen for client requests?",
        "What is NPM (Node Package Manager), and what is the difference between dependencies and devDependencies?",
        "What are callback functions in Node.js, and why are they so heavily used in asynchronous APIs?",
        "What is Express.js, and why is it a popular choice for routing backend requests?",
        "Explain standard HTTP status codes: what is a 200, a 404, and a 500 error?"
      ],
      SCENARIO: [
        "Scenario: You write code to read a file asynchronously, but your console.log(data) runs BEFORE the file is finished reading, printing 'undefined'. Why does this happen, and how do you fix it?",
        "Scenario: You are building a server in Node.js and need to serve a static HTML page to anyone visiting the root URL '/'. Write a conceptual router mapping to do this."
      ],
      HR: [
        "What got you interested in building backend systems with Javascript, and what are your favorite features of Node.js?",
        "Describe a basic backend server or database API you built. What database did you connect it to, and what was your experience?"
      ]
    },
    Mid: {
      TECHNICAL: [
        "Explain the Node.js Event Loop. How do the Call Stack, Callback Queue, and Microtask Queue coordinate task execution?",
        "What is Express Middleware? Explain how custom middleware can modify requests, log entries, and handle errors.",
        "What are Node.js Streams and Buffers? When is it highly beneficial to stream data rather than reading it into memory?",
        "Explain the difference between event-driven programming (EventEmitter) and standard procedural code structures in Node.js.",
        "What is error-first callback styling, and how did modern Promises and async/await syntax resolve 'Callback Hell'?",
        "How do you implement secure JWT authentication and route protection in an Express application?",
        "What is clustering in Node.js, and how does it help utilize multi-core CPU architectures?"
      ],
      SCENARIO: [
        "Scenario: Your Express API endpoint `/api/download` crashes with an 'Out of Memory' error when 10 users simultaneously download a 2GB file. How do you refactor this using Node streams to handle it safely?",
        "Scenario: An API needs to rate-limit clients to prevent server floods. How do you design and write a middleware using Redis to limit users to 100 requests per minute?"
      ],
      HR: [
        "How do you write automated test suites for your Node.js APIs? What is your experience with supertest, Mocha, or Jest?",
        "Describe a time you had a technical disagreement with a team member regarding database schema structures or API routing. How did you reach a consensus?"
      ]
    },
    Senior: {
      TECHNICAL: [
        "Explain advanced multiprocessing in Node.js: how do Worker Threads differ from the Cluster module and child processes?",
        "How do you capture, read, and analyze memory heap dumps to trace hidden memory leaks in active production Node clusters?",
        "Explain the concept of backpressure in streams. How do write/drain events prevent server buffer choking during data transfers?",
        "How do you secure a production Node.js server cluster against advanced threats like SQL injection, CSRF, and prototype pollution?",
        "What are the performance differences between traditional REST APIs, GraphQL engines, and high-performance gRPC systems in Node.js?"
      ],
      SCENARIO: [
        "Scenario: A real-time Node.js WebSocket gateway server chokes and drops connections when active users spike to 100,000. Walk me through your diagnostic and scale architectures (Redis adapters, load balancers).",
        "Scenario: You are implementing a distributed, transactional backend pipeline across 4 microservices. One service fails mid-transaction. How do you implement the Saga Pattern in Node to restore data consistency?"
      ],
      HR: [
        "How do you govern backend coding standards, API contract versioning, and package security audits in an enterprise dev team?",
        "Describe a time you had to lead a monolithic Node migration into a serverless or microservices mesh. What were your risk mitigation steps?"
      ]
    }
  },
  "SQL Developer": {
    Junior: {
      TECHNICAL: [
        "What is a database table, and what is the difference between a row and a column?",
        "Explain what a Primary Key is and why every table should have one.",
        "What is the difference between a SELECT query and an UPDATE query?",
        "What is the WHERE clause used for, and how do you filter records using AND and OR operators?",
        "What is the difference between a NULL value and an empty string in a database table?",
        "Explain the purpose of the ORDER BY clause and how you sort results ascending or descending.",
        "What is the Foreign Key constraint, and how does it establish relationships between tables?",
        "What are standard aggregate functions (SUM, AVG, COUNT, MIN, MAX) and how do they aggregate rows?"
      ],
      SCENARIO: [
        "Scenario: You run a query to select a user's details by their ID, but it returns zero rows even though the user exists. What basic checks do you run on your SQL statement?",
        "Scenario: You want to delete all inactive accounts that haven't logged in since 2020. Write a conceptual DELETE statement to accomplish this safely."
      ],
      HR: [
        "Why do you enjoy working with data structures and SQL databases, and what SQL platforms (PostgreSQL, MySQL, Oracle) are you most familiar with?",
        "Tell me about a time you had to write a query to extract data for a report. How did you structure your SELECT statement?"
      ]
    },
    Mid: {
      TECHNICAL: [
        "Explain the differences between INNER JOIN, LEFT OUTER JOIN, RIGHT OUTER JOIN, and FULL OUTER JOIN.",
        "What is the GROUP BY clause, and how does it differ from the standard WHERE filtering? When must you use HAVING?",
        "Explain Database Normalization. What are the core rules of First, Second, and Third Normal Forms (1NF, 2NF, 3NF)?",
        "What is a Subquery? How does a correlated subquery differ from a non-correlated subquery?",
        "What is a SQL Transaction? Explain the significance of COMMIT, ROLLBACK, and transaction isolation levels.",
        "What is a Database View, and what are the benefits of using a View over querying raw tables directly?",
        "Explain the difference between clustered and non-clustered indexes. How do they affect database pages?"
      ],
      SCENARIO: [
        "Scenario: You have two tables: `Customers` and `Orders`. You need to write a query that lists all Customers who have NEVER placed a single order. How do you implement this using LEFT JOIN or NOT EXISTS?",
        "Scenario: A critical reporting query is taking 3 minutes to execute, locking tables. How do you analyze the execution plan to find the slow index or join bottleneck?"
      ],
      HR: [
        "How do you ensure data integrity in your SQL designs? What is your approach to writing clean, commented, and readable SQL code?",
        "Describe a time when you accidentally modified or deleted data in a dev database. How did you handle the situation and resolve it?"
      ]
    },
    Senior: {
      TECHNICAL: [
        "Explain Window Functions (ROW_NUMBER, DENSE_RANK, LEAD, LAG) and how they partition rows compared to GROUP BY.",
        "What is the difference between a Stored Procedure and a User-Defined Function (UDF)? What are the performance implications of procedural loops?",
        "How do database query optimizers execute queries? Explain index scans vs index seeks, hash joins vs nested loop joins.",
        "Explain Common Table Expressions (CTEs) and how recursive CTEs can traverse hierarchical tree structures (like organizational charts).",
        "Explain database concurrency models (Optimistic vs Pessimistic concurrency) and how database engines handle lock escalations."
      ],
      SCENARIO: [
        "Scenario: You need to migrate 50 million records from a legacy transactional database to a new data warehouse with zero system downtime. How do you plan, batch, and execute this ETL operation?",
        "Scenario: Your production database experiences deadlocks during nightly batch updates. How do you profile, identify the lock sequence mismatch, and resolve it permanently?"
      ],
      HR: [
        "How do you design database schemas to support high data scalability, and how do you mentor developers on avoiding N+1 query problems in application code?",
        "Tell me about a time you had to make a critical decision on database storage engines or scaling strategies. What were the trade-offs?"
      ]
    }
  },
  "Software Tester": {
    Junior: {
      TECHNICAL: [
        "What is software testing, and why is it crucial in the software development lifecycle?",
        "Explain the difference between Manual Testing and Automation Testing. When would you choose Manual?",
        "What is a test case? What are the key details that make a test case high quality?",
        "What is a bug, and what are the absolute must-have details in a high-quality bug report?",
        "Explain the difference between functional testing and non-functional testing.",
        "What is regression testing, and when should it be executed?",
        "What is black-box testing vs white-box testing?",
        "What is a smoke test, and how does it differ from a full regression suite?"
      ],
      SCENARIO: [
        "Scenario: You find a bug on a website where clicking a button does not register, but only on Chrome mobile view. What steps do you take to isolate the bug and document it?",
        "Scenario: The product owner delivers a new login feature with no written requirements. How do you approach testing this feature to ensure it is secure and functional?"
      ],
      HR: [
        "What got you interested in quality assurance and testing, and what qualities do you think make an exceptional software tester?",
        "Tell me about a project where you discovered a critical bug right before launch. How did you report it, and how did the team react?"
      ]
    },
    Mid: {
      TECHNICAL: [
        "Explain the core differences between Unit Testing, Integration Testing, and System Testing.",
        "What is boundary value analysis and equivalence partitioning? How do they help reduce test case counts?",
        "What is a test plan? What are the key elements included in a standard test plan document?",
        "Explain the bug lifecycle. What is the difference between a bug marked as 'Deferred' vs 'Declined'?",
        "What is API testing, and what are the key assertions you make on a JSON response (status, payload, latency)?",
        "Explain the role of Test-Driven Development (TDD). How does it affect code quality?",
        "What is Exploratory Testing, and when is it most effective compared to scripted manual test cases?"
      ],
      SCENARIO: [
        "Scenario: A critical bug is discovered in production by a client, but it was never caught in staging. Walk me through your post-mortem analysis to find the gap in the test suite.",
        "Scenario: You are assigned to test a complex financial calculator. How do you design your test cases to ensure edge cases (e.g., negative values, maximum integer limits) are covered?"
      ],
      HR: [
        "How do you handle a scenario where a developer rejects your bug report, claiming it is 'not a bug, but a feature'?",
        "How do you prioritize your test suites when QA testing time is cut in half due to previous development delays?"
      ]
    },
    Senior: {
      TECHNICAL: [
        "Explain how you design a complete Test Strategy for a complex distributed microservices system.",
        "How do you implement Shift-Left testing in a CI/CD pipeline? How do automated gates prevent regressions?",
        "What is the difference between Performance Testing, Load Testing, and Stress Testing? What metrics (throughput, error rates) do you analyze?",
        "Explain how you evaluate test coverage. What is the difference between code coverage and functional test coverage?",
        "How do you manage test data in an automated enterprise ecosystem? How do you ensure data isolation across parallel runs?"
      ],
      SCENARIO: [
        "Scenario: You are hired to establish a brand-new QA department for a company that currently has zero testing procedures, legacy code, and multiple weekly production regressions. What is your 30-60-90 day plan?",
        "Scenario: A nightly automated regression suite of 2,000 tests has a 10% flaky failure rate, leading to ignored build flags. How do you profile, identify, and resolve this flakiness permanently?"
      ],
      HR: [
        "How do you advocate for quality standards to product executives who want to ship fast, and how do you mentor junior QA engineers in transition to automation?",
        "Tell me about a time you had to make a critical decision regarding QA framework tooling (e.g. choosing between Playwright vs Selenium). What were the trade-offs?"
      ]
    }
  },
  "Manual Tester": {
    Junior: {
      TECHNICAL: [
        "What is manual testing, and why is human observation indispensable in quality assurance?",
        "What is a test case? Explain the significance of pre-conditions, steps, and expected results.",
        "What details must you include in a bug ticket to make it immediately actionable for a developer?",
        "Explain the difference between positive testing and negative testing with a simple example.",
        "What is UI testing, and what visual or functional details do you typically verify?",
        "What is exploratory testing, and how does it differ from executing formal test scripts?",
        "Explain the difference between severity and priority in a bug ticket.",
        "What is standard smoke testing, and when should a QA tester run a smoke test?"
      ],
      SCENARIO: [
        "Scenario: You are manual testing an e-commerce checkout page. When you double-click the 'Pay Now' button, it submits the order twice. What is your test scenario design to isolate this?",
        "Scenario: A developer sends you a build and says 'it works on my machine.' How do you document and prove that a bug exists on staging in multiple browsers?"
      ],
      HR: [
        "What makes a great manual tester, and how do you ensure you are thorough and meticulous when running repetitive test suites?",
        "Tell me about a time you had to test an extremely boring or repetitive feature. How did you maintain your focus to ensure no bugs leaked?"
      ]
    },
    Mid: {
      TECHNICAL: [
        "What is equivalence partitioning and boundary value analysis? Give an example of how you apply these to manual form testing.",
        "Explain the difference between System testing, Sanity testing, and User Acceptance Testing (UAT).",
        "How do you design a Test Matrix to ensure cross-browser compatibility (Chrome, Safari, Firefox) and mobile responsiveness?",
        "What is a bug lifecycle? Walk me through states like New, Assigned, Open, Test, Verified, and Closed.",
        "Explain what API manual testing is. How do you use tools like Postman to verify endpoints manually?",
        "What is database validation testing? How do you run basic SQL queries to verify that UI submissions wrote correctly?",
        "What is a Test Coverage report, and how do you calculate if your manual test cases align with the requirements?"
      ],
      SCENARIO: [
        "Scenario: You are manually testing a localized site in German and French. The text strings are wrapping incorrectly and breaking the layout. How do you write this up for the developers and designers?",
        "Scenario: A critical regression is shipped in a production release. It is a feature you manually tested yesterday. What is your post-incident analysis to find the test gap?"
      ],
      HR: [
        "How do you communicate complex technical bugs to non-technical product owners or project managers?",
        "How do you handle a developer who is defensive about their work and pushes back on the bugs you raise?"
      ]
    },
    Senior: {
      TECHNICAL: [
        "How do you author and coordinate a high-level Test Strategy for a multi-platform release (Web, iOS, Android)?",
        "Explain the difference between Exploratory Session-Based Testing and ad-hoc testing. How do you track exploratory charters?",
        "How do you manage User Acceptance Testing (UAT) with real business clients who are not technical testers?",
        "Explain how you design manual test scenarios for complex asynchronous system flows (e.g. background batch processing).",
        "How do you analyze manual testing efficiency? What metrics (bug escape rate, test execution velocity) do you present to QA directors?"
      ],
      SCENARIO: [
        "Scenario: You are coordinating manual testing for a major banking feature release with 5 distinct integrations. The release is in 3 days. Walk me through your test execution scheduling and defect prioritization plan.",
        "Scenario: The development team migrates from a monolithic setup to microservices, changing multiple system interfaces. How do you manually verify data flow consistency across the systems?"
      ],
      HR: [
        "As a Senior Manual Tester, how do you manage defect triage meetings, and how do you handle conflicts between development leads and product managers on bug severity?",
        "Tell me about a time you had to reject a release candidate because of quality issues. How did you stand your ground against management pressure to ship?"
      ]
    }
  },
  "Automation Tester": {
    Junior: {
      TECHNICAL: [
        "What is automation testing, and what are the main criteria you use to decide if a test should be automated?",
        "What is a locator in UI automation? What is the difference between ID, ClassName, XPath, and CSS selectors?",
        "In automation frameworks, what are assertions and why are they crucial in test scripts?",
        "Explain the basic structure of a test script (Setup, Execution, Verification, Teardown).",
        "What is a Test Runner? What are standard test frameworks you are familiar with (JUnit, TestNG, Mocha)?",
        "What is git, and why do automation engineers use it to coordinate test code updates?",
        "What is a hard assert vs a soft assert in automation scripts?",
        "What is headless browser execution, and what are the benefits regarding test speed?"
      ],
      SCENARIO: [
        "Scenario: Your automated UI test fails because an element is not immediately visible on the page due to slow network rendering. How do you implement explicit waits to resolve this?",
        "Scenario: Write a conceptual selenium or playwright code snippet to locate a username field, enter 'testuser', and click the submit button."
      ],
      HR: [
        "What got you interested in writing code specifically for testing and automation, and what languages (Java, Javascript, Python) do you prefer for test frameworks?",
        "Tell me about your first automated test script. What did it automate, and what challenges did you face when running it?"
      ]
    },
    Mid: {
      TECHNICAL: [
        "What is the Page Object Model (POM) design pattern? Why is POM highly recommended for UI automation suites?",
        "Explain the difference between Implicit, Explicit, and Fluent Waits. Why should you avoid implicit waits?",
        "How do you handle dynamic elements (locators that change ID on every page refresh) in automation frameworks?",
        "Explain what API automation is. How do you write automated tests for RESTful endpoints using RestAssured or Axios?",
        "What is Data-Driven Testing? How do you parameterize automated tests using CSV or JSON data layers?",
        "What is CI/CD, and how do you configure automated test execution to trigger on a Jenkins or GitHub Actions pipeline?",
        "How do you handle multi-window tabs, iframes, and alert dialogs in UI automation suites?"
      ],
      SCENARIO: [
        "Scenario: An automated test script runs perfectly on your local machine, but fails 40% of the time when executed on the CI/CD server. How do you diagnose, trace, and resolve this flakiness?",
        "Scenario: You are designing an automation framework for a portal that has a complex multi-step signup process. How do you build modular, reusable helper methods to prevent code duplication?"
      ],
      HR: [
        "How do you maintain a healthy balance between writing new automation scripts and refactoring/fixing existing failing automated tests?",
        "How do you present the value (ROI) of test automation to team managers who think manual QA is faster in the short term?"
      ]
    },
    Senior: {
      TECHNICAL: [
        "How do you design a highly scalable, parallel-execution automation framework from scratch using Playwright, Selenium, or Cypress?",
        "Explain the differences between BDD (Behavior-Driven Development) frameworks like Cucumber vs standard TDD test runner architectures.",
        "How do you manage test execution reporting? Explain how you configure reports like Allure or ExtentReports to automatically log screenshots and video streams on CI/CD failures.",
        "Explain advanced test execution optimization: grid networks, dockerized browser containers (e.g. Selenoid), and sharding test suites.",
        "How do you design test frameworks to support API Mocking, DB verification, and UI checks in a single automated suite?"
      ],
      SCENARIO: [
        "Scenario: Your automated UI test fails because an element is not immediately visible on the page due to slow network rendering. How do you implement explicit waits to resolve this?",
        "Scenario: You are designing an automation framework for a portal that has a complex multi-step signup process. How do you build modular, reusable helper methods to prevent code duplication?"
      ],
      HR: [
        "How do you drive automation standards across development and QA teams, and how do you convince developers to write automation hooks (like custom data-testid attributes)?",
        "Describe a time you built or refactored an automation framework that significantly reduced production defect escape rates. What were the key metrics of success?"
      ]
    }
  }
};

const shuffleArray = (array) => {
  const arr = [...array];
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
};

export const getMockQuestions = (role, level) => {
  let targetRoleKey = "Software Tester";
  
  if (role.includes("Java")) {
    targetRoleKey = "Java Developer";
  } else if (role.includes("Python")) {
    targetRoleKey = "Python Developer";
  } else if (role.includes("Frontend")) {
    targetRoleKey = "Frontend Developer";
  } else if (role.includes("Backend")) {
    targetRoleKey = "Backend Developer";
  } else if (role.includes("SQL")) {
    targetRoleKey = "SQL Developer";
  } else if (role.includes("Automation Tester")) {
    targetRoleKey = "Automation Tester";
  } else if (role.includes("Manual Tester")) {
    targetRoleKey = "Manual Tester";
  } else if (role.includes("Software Tester")) {
    targetRoleKey = "Software Tester";
  }

  const difficulty = MOCK_POOLS[targetRoleKey] ? level : "Junior";
  const pool = MOCK_POOLS[targetRoleKey] ? MOCK_POOLS[targetRoleKey][difficulty] : MOCK_POOLS["Software Tester"]["Junior"];

  const shuffledTech = shuffleArray(pool.TECHNICAL);
  const shuffledScenario = shuffleArray(pool.SCENARIO);
  const shuffledHR = shuffleArray(pool.HR);

  const questions = [
    ...shuffledTech.slice(0, 7),
    ...shuffledScenario.slice(0, 2),
    ...shuffledHR.slice(0, 1)
  ];

  return shuffleArray(questions);
};

const getMockFeedback = (questions, userAnswers, role) => {
  const reviews = questions.map((q, idx) => {
    const ans = userAnswers[idx] || "";
    const isShort = ans.length < 50;
    
    // 1-5 scoring system! (0 if empty/skipped)
    let score = 0;
    if (ans && ans !== "(Answer skipped)" && ans !== "(Answer skipped/provided silently)") {
      score = isShort ? 3 : 5;
    }
    
    return {
      question: q,
      userAnswer: ans || "(No spoken or typed response was recorded)",
      score: score,
      critique: ans && score > 0
        ? (isShort 
            ? "Your response was conceptually on-track but brief. To earn full marks, expand your explanation with direct technical keywords and past project examples." 
            : "Excellent, highly comprehensive response! You named key concepts, demonstrated direct level-appropriate knowledge, and explained the context clearly.")
        : "This question was not attempted or skipped. Unattempted questions receive a score of 0 points and significantly lower the evaluator's confidence.",
      modelAnswer: `An outstanding response would start with a direct definition: "Start by defining the underlying concept clearly and highlighting its main benefits (e.g. OOP encapsulation, context scoping, decorators, locators)." 

Then, provide concrete techniques:
1. **Definition & Concepts:** "Explain the core mechanics and standard terminology."
2. **Real-world Example:** "Cite a brief, practical scenario where you resolved a similar challenge (e.g. try-catch exception tracing, relative XPath optimizations, promise maps)."
3. **Best Practices:** "Mention automatic linting, test suites, or modular refactoring."`
    };
  });

  const totalPoints = reviews.reduce((sum, r) => sum + r.score, 0);
  const overallPercentage = Math.round((totalPoints / 50) * 100);

  return {
    overallScore: overallPercentage, // Out of 100% (computed from totalPoints/50)
    subscores: {
      technical: overallPercentage >= 50 ? Math.min(overallPercentage + 5, 95) : Math.max(overallPercentage - 5, 10),
      communication: overallPercentage >= 50 ? Math.min(overallPercentage - 2, 90) : Math.max(overallPercentage, 10),
      resumeAlignment: overallPercentage >= 50 ? Math.min(overallPercentage + 2, 92) : Math.max(overallPercentage - 2, 10)
    },
    resumeFitInsights: `You demonstrated solid theoretical knowledge in modern ${role} development patterns. However, your answers were slightly conversational and lacked quantitative impact. For instance, when describing optimization, it is highly recommended to mention specific profiling tools (like Chrome DevTools Performance tab, React Profiler) and state specific metrics (e.g., "reduced initial render time by 40%"). Also, ensure your resume highlights architectural decisions rather than just language skills.`,
    actionPlan: [
      "Practice using concrete behavioral structures like the STAR method (Situation, Task, Action, Result) to make communication more impactful.",
      "Incorporate browser performance profiling terminology (e.g., reflows, paint, bundle splitting, hydration) into technical answers.",
      "Review accessibility guidelines (WAI-ARIA) and semantic design, as recruiters highly value developers who build inclusive interfaces."
    ],
    reviews: reviews
  };
};
