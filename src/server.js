import express from 'express';
import http from 'http';
import { Server } from 'socket.io';
import cors from 'cors';
import 'dotenv/config';

const PORT = process.env.PORT
const furl = process.env.FRONTEND_URL
const app = express();
app.use(cors());
const server = http.createServer(app);
const io = new Server(server, { 
  cors: { origin: furl, methods: ["GET", "POST"] } 
});

// Helper to keep track of names associated with socket IDs
const socketToName = {};

io.on('connection', (socket) => {
  socket.on('join_room', (name, room) => {
    socket.join(room);
    socketToName[socket.id] = name;

    // 1. Tell existing users that someone new joined
    socket.to(room).emit('user-connected', name, socket.id);
    
    console.log(`${name} (${socket.id}) joined room ${room}`);
  });

  // 2. Modified Offer: Include the sender's name so the receiver can display it
  socket.on('offer', (data) => {
    socket.to(data.to).emit('offer', { 
        offer: data.offer, 
        from: socket.id, 
        senderName: socketToName[socket.id] // Pass name here!
    });
  });

  socket.on('answer', (data) => {
    socket.to(data.to).emit('answer', { answer: data.answer, from: socket.id });
  });

  socket.on('ice-candidate', (data) => {
    socket.to(data.to).emit('ice-candidate', { candidate: data.candidate, from: socket.id });
  });

  socket.on('disconnect', () => {
    delete socketToName[socket.id];
    console.log("User disconnected");
  });
});

app.get('/', (req, res) => {
  res.send(`Signaling server is running.`);
  
});
server.listen(PORT, () => console.log(`Server running on port ${PORT}`));