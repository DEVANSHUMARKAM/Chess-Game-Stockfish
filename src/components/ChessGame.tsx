import React, { useEffect, useRef, useState } from "react";
import { Chess, type Square } from "chess.js";
import { Chessboard } from "react-chessboard";
import { createEngine } from "../engine/stockfish";

export default function ChessGame() {
  const [game, setGame] = useState(new Chess());
  const engineRef = useRef<Worker | null>(null);

  const [moveSquares, setMoveSquares] = useState<{ [square: string]: any }>({});
  const [selectedSquare, setSelectedSquare] = useState<Square | null>(null);

  // GAME OVER STATE
  const [gameOver, setGameOver] = useState<{ result: string; message: string } | null>(null);

  // Inject global animations
  useEffect(() => {
    const globalStyles = document.createElement("style");
    globalStyles.innerHTML = `
      @keyframes fadeIn {
        from { opacity: 0; }
        to { opacity: 1; }
      }

      @keyframes zoomIn {
        0% { transform: scale(0.5); opacity: 0; }
        100% { transform: scale(1); opacity: 1; }
      }
    `;
    document.head.appendChild(globalStyles);
  }, []);

  // ------------------------------------------------------------
  // INIT ENGINE — RUNS ONCE
  // ------------------------------------------------------------
  useEffect(() => {
    engineRef.current = createEngine();

    console.log("Engine started");
    engineRef.current.postMessage("uci");

    engineRef.current.onmessage = (event: any) => {
      const line: string = event.data;
      console.log("ENGINE:", line);

      if (line.startsWith("bestmove")) {
        const best = line.split(" ")[1];
        const from = best.slice(0, 2) as Square;
        const to = best.slice(2, 4) as Square;

        // Apply AI move safely
        setGame((currentGame) => {
          const updated = new Chess();
          updated.load(currentGame.fen());

          const result = updated.move({
            from,
            to,
            promotion: "q",
          });

          if (result) {
            // Check if AI checkmated the user
            if (updated.isCheckmate()) {
              setGameOver({ result: "loss", message: "YOU LOST — Checkmate!" });
            }
            return updated;
          }

          return currentGame;
        });
      }
    };
  }, []);

  // ------------------------------------------------------------
  // HIGHLIGHT MOVES (LICHESS STYLE)
  // ------------------------------------------------------------
  const highlightMoves = (square: Square) => {
    const moves = game.moves({ square, verbose: true }) as Array<any>;
    const newSquares: any = {};

    moves.forEach((m) => {
      newSquares[m.to] = {
        background:
          "radial-gradient(circle at center, rgba(0,0,0,0.4) 30%, transparent 30%)",
        borderRadius: "50%",
      };
    });

    newSquares[square] = {
      background: "rgba(255,255,0,0.4)",
    };

    setMoveSquares(newSquares);
  };

  // ------------------------------------------------------------
  // SQUARE CLICK
  // ------------------------------------------------------------
  const onSquareClickHandler = (square: string) => {
    if (game.turn() === "b") return;

    const sq = square as Square;
    const piece = game.get(sq);

    if (piece && piece.color === "w") {
      setSelectedSquare(sq);
      highlightMoves(sq);
    } else {
      setSelectedSquare(null);
      setMoveSquares({});
    }
  };

  // ------------------------------------------------------------
  // HUMAN MOVE (WHITE ONLY)
  // ------------------------------------------------------------
  const onPieceDrop = (from: string, to: string) => {
    if (game.turn() === "b") return false;

    const updated = new Chess();
    updated.load(game.fen());

    const move = updated.move({
      from: from as Square,
      to: to as Square,
      promotion: "q",
    });

    if (!move) return false;

    setGame(updated);
    setSelectedSquare(null);
    setMoveSquares({});

    // Checkmate by user
    if (updated.isCheckmate()) {
      setGameOver({ result: "win", message: "YOU WON — Checkmate!" });
      return true;
    }

    engineRef.current?.postMessage(`position fen ${updated.fen()}`);
    engineRef.current?.postMessage("go depth 2");

    return true;
  };

  // ------------------------------------------------------------
  // RENDER
  // ------------------------------------------------------------
  return (
    <div style={{ width: 600, margin: "auto", paddingTop: 30 }}>
      <Chessboard
        id="AIChessboard"
        boardWidth={600}
        position={game.fen()}
        onPieceDrop={onPieceDrop}
        onSquareClick={onSquareClickHandler}
        customSquareStyles={moveSquares}
      />

      {/* FULL SCREEN WIN/LOSE OVERLAY */}
      {gameOver && (
        <div style={overlayStyle}>
          <div style={popupStyle}>
            <h1 style={messageStyle}>{gameOver.message}</h1>

            <button style={buttonStyle} onClick={() => window.location.reload()}>
              Restart Game
            </button>
          </div>
        </div>
      )}
    </div>
  );
}

// ------------------------------------------------------------
// STYLES
// ------------------------------------------------------------
const overlayStyle: any = {
  position: "fixed",
  top: 0,
  left: 0,
  width: "100vw",
  height: "100vh",
  backgroundColor: "rgba(0,0,0,0.85)",
  display: "flex",
  alignItems: "center",
  justifyContent: "center",
  zIndex: 9999,
  animation: "fadeIn 1s",
};

const popupStyle: any = {
  textAlign: "center",
};

const messageStyle: any = {
  fontSize: "4rem",
  color: "white",
  fontWeight: "bold",
  marginBottom: "30px",
  animation: "zoomIn 0.8s ease-out",
};

const buttonStyle: any = {
  padding: "10px 30px",
  fontSize: "1.2rem",
  background: "#ffffff",
  border: "none",
  borderRadius: "8px",
  cursor: "pointer",
  transition: "0.2s",
};
