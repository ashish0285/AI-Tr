// MongoDB initialization script for e-commerce notifications
db = db.getSiblingDB('ecommerce_notifications');

db.createCollection('notifications', {
  validator: {
    $jsonSchema: {
      bsonType: 'object',
      required: ['user_id', 'type', 'subject', 'body', 'status'],
      properties: {
        user_id:   { bsonType: 'int',    description: 'User ID from PostgreSQL' },
        type:      { enum: ['email', 'in_app'] },
        subject:   { bsonType: 'string' },
        body:      { bsonType: 'string' },
        status:    { enum: ['pending', 'sent', 'failed'] },
        error:     { bsonType: 'string' },
        metadata:  { bsonType: 'object' },
      },
    },
  },
});

db.notifications.createIndex({ user_id: 1, createdAt: -1 });
db.notifications.createIndex({ status: 1 });
db.notifications.createIndex({ createdAt: 1 }, { expireAfterSeconds: 90 * 24 * 3600 }); // 90-day TTL

// Activity logs collection (append-only)
db.createCollection('activity_logs');
db.activity_logs.createIndex({ user_id: 1, timestamp: -1 });
db.activity_logs.createIndex({ event: 1 });
db.activity_logs.createIndex({ timestamp: 1 }, { expireAfterSeconds: 180 * 24 * 3600 }); // 180-day TTL

print('MongoDB ecommerce_notifications initialized');
