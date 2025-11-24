// Worker that loads stockfish.js from the public folder

// Create a Worker that loads stockfish.js script
const engine = new Worker('/stockfish.js');

// Forward messages from React → engine
onmessage = (event) => {
  engine.postMessage(event.data);
};

// Forward messages from engine → React
engine.onmessage = (event) => {
  postMessage(event.data);
};
