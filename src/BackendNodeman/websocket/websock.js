// Add WebSocket server for signaling
const WebSocket = require('ws');
const wss = new WebSocket.Server({ port: 8080 });

const rooms = new Map();

wss.on('connection', (ws) => {
  ws.on('message', (message) => {
    const data = JSON.parse(message);
    
    switch (data.type) {
      case 'join':
        if (!rooms.has(data.roomId)) {
          rooms.set(data.roomId, new Set());
        }
        rooms.get(data.roomId).add(ws);
        
        // Notify others in the room
        rooms.get(data.roomId).forEach(client => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              type: 'user-joined',
              userId: data.userId,
              userName: data.userName
            }));
          }
        });
        break;
        
      case 'offer':
      case 'answer':
      case 'ice-candidate':
        // Forward signaling messages to specific user
        rooms.get(data.roomId)?.forEach(client => {
          if (client !== ws && client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              ...data,
              senderId: data.userId
            }));
          }
        });
        break;
        
      case 'leave':
        rooms.get(data.roomId)?.delete(ws);
        // Notify others
        rooms.get(data.roomId)?.forEach(client => {
          if (client.readyState === WebSocket.OPEN) {
            client.send(JSON.stringify({
              type: 'user-left',
              userId: data.userId
            }));
          }
        });
        break;
    }
  });
  
  ws.on('close', () => {
    // Clean up
    rooms.forEach((clients, roomId) => {
      clients.delete(ws);
      if (clients.size === 0) {
        rooms.delete(roomId);
      }
    });
  });
});
module.exports =webSlocketServer;