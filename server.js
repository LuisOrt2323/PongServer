// Server.js - Running on Glitch
const express = require('express');
const http = require('http');
const { Server } = require('socket.io');

const app = express();
const server = http.createServer(app);
const io = new Server(server);

const PORT = 3000;

// Sirve la carpeta 'public' donde estará index.html
app.use(express.static('public'));

let players = []; // Track connected players (max 2)

io.on('connection', (socket) => {
    if (players.length >= 2) {
        socket.emit('status', 'Room full');
        socket.disconnect(true);
        return;
    }
    
    // Assign player role (P1 is always Host, P2 is always Guest)
    const playerId = players.length === 0 ? 1 : 2;
    players.push({ id: playerId, socket: socket });
    
    console.log(`Player ${playerId} connected. Total: ${players.length}`);
    socket.emit('player_id', playerId); // Tell the client its ID

    if (players.length === 2) {
        // Start the game for both players
        io.emit('start_game', 'Connected! Duel starting...');
    } else {
        socket.emit('status', 'Waiting for partner...');
    }

    // --- GAME EVENT LISTENERS ---
    
    // 1. Paddle Movement (Broadcasts to the other player)
    socket.on('move', (data) => {
        // Relay the move to the *other* player only
        const targetPlayer = players.find(p => p.id !== playerId);
        if (targetPlayer) {
            targetPlayer.socket.emit('other_move', data);
        }
    });

    // 2. Ball/Score Update (Host sends, Guest receives)
    socket.on('ball_update', (data) => {
        // Only Player 1 (Host) sends the ball state
        if (playerId === 1) {
            const targetPlayer = players.find(p => p.id === 2);
            if (targetPlayer) {
                targetPlayer.socket.emit('receive_ball_update', data);
            }
        }
    });

    // --- DISCONNECT ---
    socket.on('disconnect', () => {
        players = players.filter(p => p.socket.id !== socket.id);
        io.emit('status', 'Partner disconnected. Waiting for new connection...');
        console.log(`Player ${playerId} disconnected. Total: ${players.length}`);
    });
});

server.listen(PORT, () => {
    console.log(`Server listening on port ${PORT}`);
});
