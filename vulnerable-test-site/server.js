const express = require("express");
const path = require("path");
const sqlite3 = require("sqlite3").verbose();
const { exec } = require("child_process");
const fs = require("fs");

const app = express();

const PORT = process.env.PORT || 9001;

app.use(express.urlencoded({ extended: true }));
app.use(express.json());

app.use(express.static(path.join(__dirname, "public")));

/*
 * SQLite database
 */

const db = new sqlite3.Database("./test.db", (error) => {
  if (error) {
    console.error("[DB] Connection failed:", error.message);
    return;
  }

  console.log("[DB] Connected to SQLite");
});

/*
 * Create sample database
 */

db.serialize(() => {
  db.run(`
    CREATE TABLE IF NOT EXISTS users (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT NOT NULL,
      password TEXT NOT NULL,
      email TEXT
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS products (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      name TEXT NOT NULL,
      description TEXT,
      price REAL
    )
  `);

  db.run(`
    CREATE TABLE IF NOT EXISTS comments (
      id INTEGER PRIMARY KEY AUTOINCREMENT,
      username TEXT,
      comment TEXT
    )
  `);

  /*
   * Sample users
   */

  db.get("SELECT COUNT(*) AS count FROM users", (error, row) => {
    if (error) {
      console.error(error);
      return;
    }

    if (row.count === 0) {
      db.run(`
          INSERT INTO users
          (username, password, email)
          VALUES
          ('admin', 'admin123', 'admin@example.com'),
          ('john', 'password123', 'john@example.com'),
          ('alice', 'alice123', 'alice@example.com')
        `);
    }
  });

  /*
   * Sample products
   */

  db.get("SELECT COUNT(*) AS count FROM products", (error, row) => {
    if (error) {
      console.error(error);
      return;
    }

    if (row.count === 0) {
      db.run(`
          INSERT INTO products
          (name, description, price)
          VALUES
          ('Laptop', 'Development laptop', 1200),
          ('Keyboard', 'Mechanical keyboard', 100),
          ('Mouse', 'Wireless mouse', 50),
          ('Monitor', '27 inch monitor', 350)
        `);
    }
  });
});

/*
 * Main vulnerable endpoint
 */

app.post("/test", (req, res) => {
  const method = req.body.method;
  const value = req.body.value || "";
  const username = req.body.username || "guest";

  console.log("[TEST]", {
    method,
    value,
    ip: req.ip,
  });

  /*
   * --------------------------------------------------
   * SQL INJECTION - SEARCH
   * --------------------------------------------------
   */

  if (method === "search") {
    /*
     * INTENTIONALLY VULNERABLE
     *
     * User input is directly inserted
     * into the SQL query.
     */

    const query = `
      SELECT *
      FROM products
      WHERE name LIKE '%${value}%'
      OR description LIKE '%${value}%'
    `;

    console.log("[SQL]", query);

    db.all(query, (error, rows) => {
      if (error) {
        return res.status(500).send(`
          <h2>SQL Error</h2>
          <pre>${escapeHtml(error.message)}</pre>
        `);
      }

      return res.send(`
        <h2>Search Results</h2>

        <pre>${escapeHtml(JSON.stringify(rows, null, 2))}</pre>
      `);
    });

    return;
  }

  /*
   * --------------------------------------------------
   * SQL INJECTION - LOGIN
   * --------------------------------------------------
   */

  if (method === "login") {
    const password = req.body.password || "";

    /*
     * INTENTIONALLY VULNERABLE
     */

    const query = `
      SELECT id, username, email
      FROM users
      WHERE username = '${value}'
      AND password = '${password}'
    `;

    console.log("[SQL]", query);

    db.get(query, (error, row) => {
      if (error) {
        return res.status(500).send(`
          <h2>SQL Error</h2>
          <pre>${escapeHtml(error.message)}</pre>
        `);
      }

      if (!row) {
        return res.status(401).send(`
          <h2>Login Failed</h2>
          <p>Invalid username or password.</p>
        `);
      }

      return res.send(`
        <h2>Login Successful</h2>

        <pre>${escapeHtml(JSON.stringify(row, null, 2))}</pre>
      `);
    });

    return;
  }

  /*
   * --------------------------------------------------
   * XSS
   * --------------------------------------------------
   */

  if (method === "xss") {
    /*
     * INTENTIONALLY VULNERABLE
     *
     * User input is inserted directly
     * into HTML without escaping.
     */

    return res.send(`
      <!DOCTYPE html>
      <html>
      <head>
        <title>XSS Test</title>
      </head>

      <body>

        <h1>XSS Test</h1>

        <p>Hello ${username}</p>

        <div>
          ${value}
        </div>

        <br>

        <a href="/">
          Back
        </a>

      </body>
      </html>
    `);
  }

  /*
   * --------------------------------------------------
   * STORED XSS
   * --------------------------------------------------
   */

  if (method === "comment") {
    /*
     * Store comment
     */

    db.run(
      `
      INSERT INTO comments
      (username, comment)
      VALUES (?, ?)
      `,
      [username, value],
      (error) => {
        if (error) {
          return res.status(500).send(`
            <h2>Database Error</h2>
            <pre>${escapeHtml(error.message)}</pre>
          `);
        }

        /*
         * INTENTIONALLY VULNERABLE
         *
         * Comments are rendered without
         * HTML escaping.
         */

        db.all(
          `
          SELECT *
          FROM comments
          ORDER BY id DESC
          `,
          (error, rows) => {
            if (error) {
              return res.status(500).send(error.message);
            }

            const comments = rows
              .map(
                (comment) => `
                  <div class="comment">
                    <strong>${comment.username}</strong>
                    <p>${comment.comment}</p>
                  </div>
                `,
              )
              .join("");

            return res.send(`
              <!DOCTYPE html>

              <html>

              <head>
                <title>Comments</title>

                <style>
                  body {
                    font-family: Arial;
                    max-width: 900px;
                    margin: 40px auto;
                  }

                  .comment {
                    padding: 15px;
                    margin: 10px 0;
                    border: 1px solid #ddd;
                  }
                </style>

              </head>

              <body>

                <h1>Comments</h1>

                ${comments}

                <br>

                <a href="/">
                  Back
                </a>

              </body>

              </html>
            `);
          },
        );
      },
    );

    return;
  }

  /*
   * --------------------------------------------------
   * COMMAND INJECTION
   * --------------------------------------------------
   */

  if (method === "ping") {
    /*
     * INTENTIONALLY VULNERABLE
     *
     * User input is passed directly
     * to a shell command.
     */

    const command = `ping -c 1 ${value}`;

    console.log("[COMMAND]", command);

    exec(command, (error, stdout, stderr) => {
      return res.send(`
        <h2>Ping Result</h2>

        <pre>${escapeHtml(stdout || stderr || error?.message || "")}</pre>

        <br>

        <a href="/">
          Back
        </a>
      `);
    });

    return;
  }

  /*
   * --------------------------------------------------
   * PATH TRAVERSAL
   * --------------------------------------------------
   */

  if (method === "file") {
    /*
     * INTENTIONALLY VULNERABLE
     */

    const filePath = path.join(__dirname, "files", value);

    console.log("[FILE]", filePath);

    fs.readFile(filePath, "utf8", (error, content) => {
      if (error) {
        return res.status(404).send(`
          <h2>File Error</h2>

          <pre>${escapeHtml(error.message)}</pre>
        `);
      }

      return res.send(`
        <h2>File Content</h2>

        <pre>${escapeHtml(content)}</pre>

        <br>

        <a href="/">
          Back
        </a>
      `);
    });

    return;
  }

  /*
   * --------------------------------------------------
   * SSRF-LIKE TEST
   * --------------------------------------------------
   */

  if (method === "url") {
    /*
     * Node 20+ fetch
     *
     * INTENTIONALLY VULNERABLE:
     * no URL validation.
     */

    fetch(value)
      .then(async (response) => {
        const text = await response.text();

        return res.send(`
          <h2>Remote Response</h2>

          <p>
            Status:
            ${response.status}
          </p>

          <pre>${escapeHtml(text)}</pre>

          <br>

          <a href="/">
            Back
          </a>
        `);
      })
      .catch((error) => {
        return res.status(500).send(`
          <h2>Request Error</h2>

          <pre>${escapeHtml(error.message)}</pre>
        `);
      });

    return;
  }

  /*
   * --------------------------------------------------
   * USER LOOKUP
   * --------------------------------------------------
   */

  if (method === "user") {
    /*
     * INTENTIONALLY VULNERABLE SQL
     */

    const query = `
      SELECT id, username, email
      FROM users
      WHERE id = ${value}
    `;

    console.log("[SQL]", query);

    db.all(query, (error, rows) => {
      if (error) {
        return res.status(500).send(`
          <h2>SQL Error</h2>

          <pre>${escapeHtml(error.message)}</pre>
        `);
      }

      return res.send(`
        <h2>User Lookup</h2>

        <pre>${escapeHtml(JSON.stringify(rows, null, 2))}</pre>

        <br>

        <a href="/">
          Back
        </a>
      `);
    });

    return;
  }

  return res.status(400).json({
    error: "Unknown test method",
  });
});

/*
 * Small helper used only for pages
 * where we want to display errors safely.
 */

function escapeHtml(value) {
  return String(value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#039;");
}

/*
 * Health endpoint
 */

app.get("/health", (req, res) => {
  res.json({
    status: "ok",
    application: "Spiderwall Vulnerable Test Site",
  });
});

app.listen(PORT, "0.0.0.0", () => {
  console.log(`Vulnerable test site running on port ${PORT}`);
});
