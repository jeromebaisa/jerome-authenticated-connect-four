const express = require("express");
const cors = require("cors");
const fs = require("fs");
const bcrypt = require("bcrypt");
const jwt = require("jsonwebtoken");
const cookieParser = require("cookie-parser");
const path = require("path");

const app = express();

const ROWS = 4;
const COLS = 4;

const PORT = process.env.PORT || 3001;
const GAME_FILE = "./gameState.json";
const USERS_FILE = "./users.json";
const SECRET = "SecretKey";

app.use(cors({
  origin: "http://localhost:3000",
  credentials: true
}));

app.use(express.json());
app.use(cookieParser());

function defaultGame() {
  return {
    history: [Array(ROWS * COLS).fill(null)],
    currentMove: 0
  };
}

function loadGame() {
  try {
    return JSON.parse(fs.readFileSync(GAME_FILE));
  } catch {
    return {};
  }
}

function saveGame(games) {
  fs.writeFileSync(GAME_FILE, JSON.stringify(games, null, 2));
}

function loadUsers() {
  try {
    return JSON.parse(fs.readFileSync(USERS_FILE));
  } catch {
    return [];
  }
}

function saveUsers(users) {
  fs.writeFileSync(USERS_FILE, JSON.stringify(users, null, 2));
}

function requireLogin(req, res, next) {
  const token = req.cookies.token;

  if (!token) {
    return res.status(401).json({ message: "Please log in" });
  }

  try {
    const decoded = jwt.verify(token, SECRET);
    req.user = decoded;
    next();
  } catch {
    return res.status(401).json({ message: "Invalid login" });
  }
}

app.post("/register", async (req, res) => {
  const { email, password } = req.body;

  if (!email || !password) {
    return res.status(400).json({
      message: "Email and password are required"
    });
  }

  const users = loadUsers();

  const existingUser = users.find(user => user.email === email);

  if (existingUser) {
    return res.status(400).json({
      message: "Email already exists"
    });
  }

  const hash = await bcrypt.hash(password, 10);

  users.push({
    email,
    password: hash
  });

  saveUsers(users);

  res.json({
    message: "Account created successfully"
  });
});

app.post("/login", async (req, res) => {
  const { email, password } = req.body;

  const users = loadUsers();
  const user = users.find(user => user.email === email);

  if (!user) {
    return res.status(400).json({
      message: "Invalid username or password"
    });
  }

  const passwordMatch = await bcrypt.compare(password, user.password);

  if (!passwordMatch) {
    return res.status(400).json({
      message: "Invalid username or password"
    });
  }

  const token = jwt.sign({ email: user.email }, SECRET, {
    expiresIn: "1h"
  });

  res.cookie("token", token, {
    httpOnly: true,
    sameSite: "lax",
    secure: false
  });

  res.json({
    message: "Login successful"
  });
});

app.get("/game", requireLogin, (req, res) => {
  const games = loadGame();
  const email = req.user.email;

  if (!games[email]) {
    games[email] = defaultGame();
    saveGame(games);
  }

  res.json(games[email]);
});

app.post("/game", requireLogin, (req, res) => {
  const games = loadGame();
  const email = req.user.email;

  games[email] = {
    history: req.body.history,
    currentMove: req.body.currentMove
  };

  saveGame(games);

  res.json({
    success: true
  });
});

app.post("/reset", requireLogin, (req, res) => {
  const games = loadGame();
  const email = req.user.email;

  games[email] = defaultGame();

  saveGame(games);

  res.json(games[email]);
});

app.post("/logout", (req, res) => {
  res.clearCookie("token");

  res.json({
    message: "Logged out"
  });
});

app.use(express.static(path.join(__dirname, "../build")));

app.get(/.*/, (req, res) => {
  res.sendFile(path.join(__dirname, "../build", "index.html"));
});

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});