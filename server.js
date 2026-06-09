
const express = require("express");
const http = require("http");
const { Server } = require("socket.io");

const app = express();
const server = http.createServer(app);
const io = new Server(server);

app.use(express.static("public"));

const players = {};
const bullets = [];

function rand(min,max){ return Math.random()*(max-min)+min; }

io.on("connection", (socket) => {
  players[socket.id] = {
    id: socket.id,
    x: rand(50,750),
    y: rand(50,550),
    score: 0
  };

  socket.on("move", (data) => {
    const p = players[socket.id];
    if(!p) return;
    p.x = Math.max(10, Math.min(790, data.x));
    p.y = Math.max(10, Math.min(590, data.y));
  });

  socket.on("shoot", (data) => {
    const p = players[socket.id];
    if(!p) return;
    bullets.push({
      owner: socket.id,
      x: p.x,
      y: p.y,
      vx: data.dx * 8,
      vy: data.dy * 8
    });
  });

  socket.on("disconnect", () => {
    delete players[socket.id];
  });
});

setInterval(() => {
  for(let i = bullets.length - 1; i >= 0; i--){
    const b = bullets[i];
    b.x += b.vx;
    b.y += b.vy;

    if(b.x < 0 || b.x > 800 || b.y < 0 || b.y > 600){
      bullets.splice(i,1);
      continue;
    }

    for(const id in players){
      if(id === b.owner) continue;

      const p = players[id];
      const dx = p.x - b.x;
      const dy = p.y - b.y;

      if(Math.hypot(dx,dy) < 12){
        const shooter = players[b.owner];
        if(shooter) shooter.score++;

        p.x = rand(50,750);
        p.y = rand(50,550);

        bullets.splice(i,1);
        break;
      }
    }
  }

  io.emit("state", { players, bullets });
}, 1000/60);

server.listen(process.env.PORT || 3000, () => {
  console.log("Running on port 3000");
});
