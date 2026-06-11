import { useEffect, useRef, useState } from "react";
import "./styles.css";

const ROWS = 4;
const COLS = 4;
const SIZE = 400;
const CELL_SIZE = SIZE / COLS;

export default function App() {
  const canvasRef = useRef(null);

  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [message, setMessage] = useState("");
  const [loggedIn, setLoggedIn] = useState(false);

  const [history, setHistory] = useState([
    Array(ROWS * COLS).fill(null)
  ]);
  const [currentMove, setCurrentMove] = useState(0);

  const squares = history[currentMove];
  const redIsNext = currentMove % 2 === 0;

  useEffect(() => {
    loadGame();
  }, []);

  useEffect(() => {
  if (canvasRef.current) {
    drawBoard();
  }
}, [squares, loggedIn]);

  useEffect(() => {
    drawBoard();
  }, [squares]);

  function drawBoard() {
    const canvas = canvasRef.current;

    if (!canvas) {
      return;
    }

    const ctx = canvas.getContext("2d");

    ctx.clearRect(0, 0, SIZE, SIZE);

    for (let row = 0; row < ROWS; row++) {
      for (let col = 0; col < COLS; col++) {
        const x = col * CELL_SIZE;
        const y = row * CELL_SIZE;
        const index = row * COLS + col;

        ctx.strokeRect(x, y, CELL_SIZE, CELL_SIZE);

        const centerX = x + CELL_SIZE / 2;
        const centerY = y + CELL_SIZE / 2;

        ctx.beginPath();
        ctx.arc(centerX, centerY, CELL_SIZE / 3, 0, 2 * Math.PI);

        if (squares[index] === "red") {
          ctx.fillStyle = "red";
        } else if (squares[index] === "yellow") {
          ctx.fillStyle = "yellow";
        } else {
          ctx.fillStyle = "black";
        }

        ctx.fill();
      }
    }
  }

  function register() {
    fetch("/register", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({ email, password })
    })
      .then(res => res.json())
      .then(data => setMessage(data.message));
  }

  function login() {
    fetch("/login", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({ email, password })
    })
      .then(res => res.json())
      .then(data => {
        setMessage(data.message);

        if (data.message === "Login successful") {
          setLoggedIn(true);
          loadGame();
        }
      });
  }

  function loadGame() {
    fetch("/game", {
      credentials: "include"
    })
      .then(res => {
        if (!res.ok) {
          return null;
        }

        return res.json();
      })
      .then(data => {
        if (data && data.history && data.history[0].length === ROWS * COLS) {
          setHistory(data.history);
          setCurrentMove(data.currentMove);
          setLoggedIn(true);
        }
      });
  }

  function saveGame(nextHistory, nextMove) {
    fetch("/game", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      credentials: "include",
      body: JSON.stringify({
        history: nextHistory,
        currentMove: nextMove
      })
    });
  }

  function handleCanvasClick(e) {
    if (calculateWinner(squares)) {
      return;
    }

    const canvas = canvasRef.current;
    const rect = canvas.getBoundingClientRect();

    const scaleX = canvas.width / rect.width;

    const x = (e.clientX - rect.left) * scaleX;
    const col = Math.floor(x / CELL_SIZE);

    if (col < 0 || col >= COLS) {
      return;
    }

    const nextSquares = squares.slice();

    for (let row = ROWS - 1; row >= 0; row--) {
      const index = row * COLS + col;

      if (nextSquares[index] === null) {
        nextSquares[index] = redIsNext ? "red" : "yellow";

        const nextHistory = history.slice(0, currentMove + 1);
        nextHistory.push(nextSquares);

        const nextMove = nextHistory.length - 1;

        setHistory(nextHistory);
        setCurrentMove(nextMove);
        saveGame(nextHistory, nextMove);

        return;
      }
    }
  }

  function resetGame() {
    fetch("/reset", {
      method: "POST",
      credentials: "include"
    })
      .then(res => res.json())
      .then(data => {
        setHistory(data.history);
        setCurrentMove(data.currentMove);
      });
  }

  const winner = calculateWinner(squares);

  let status;

  if (winner) {
    status = "Winner: " + winner;
  } else {
    status = "Next Player: " + (redIsNext ? "red" : "yellow");
  }

  if (!loggedIn) {
    return (
      <div>
        <h1>Connect 4 Login</h1>

        <input
          placeholder="email"
          value={email}
          onChange={e => setEmail(e.target.value)}
        />

        <br />

        <input
          placeholder="password"
          type="password"
          value={password}
          onChange={e => setPassword(e.target.value)}
        />

        <br />

        <button onClick={register}>Create Account</button>
        <button onClick={login}>Log In</button>

        <p>{message}</p>
      </div>
    );
  }

  return (
    <div>
      <h1>Connect 4</h1>

      <p>{message}</p>

      <div>{status}</div>

      <canvas
        ref={canvasRef}
        width={SIZE}
        height={(SIZE / COLS) * ROWS}
        onClick={handleCanvasClick}
        style={{ border: "1px solid black" }}
      />

      <br />

      <button className="reset-button" onClick={resetGame}>
        Reset Game
      </button>
    </div>
  );
}

function calculateWinner(squares) {
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      const index = row * COLS + col;
      const player = squares[index];

      if (player === null) {
        continue;
      }

      if (
        col + 3 < COLS &&
        player === squares[row * COLS + col + 1] &&
        player === squares[row * COLS + col + 2] &&
        player === squares[row * COLS + col + 3]
      ) {
        return player;
      }

      if (
        row + 3 < ROWS &&
        player === squares[(row + 1) * COLS + col] &&
        player === squares[(row + 2) * COLS + col] &&
        player === squares[(row + 3) * COLS + col]
      ) {
        return player;
      }

      if (
        row + 3 < ROWS &&
        col + 3 < COLS &&
        player === squares[(row + 1) * COLS + col + 1] &&
        player === squares[(row + 2) * COLS + col + 2] &&
        player === squares[(row + 3) * COLS + col + 3]
      ) {
        return player;
      }

      if (
        row + 3 < ROWS &&
        col - 3 >= 0 &&
        player === squares[(row + 1) * COLS + col - 1] &&
        player === squares[(row + 2) * COLS + col - 2] &&
        player === squares[(row + 3) * COLS + col - 3]
      ) {
        return player;
      }
    }
  }

  return null;
}
