import mongoose from 'mongoose';
import env from './env.js';

// Subtask 1.3: Import the Mongoose model created in Subtask 1.2 and connect to MongoDB / MongoDB Atlas
import Patient from '../models/Patient.js';

mongoose.set('strictQuery', true);

export async function connectDB() {
  try {
    if (mongoose.connection.readyState === 1) {
      return mongoose.connection;
    }

    await mongoose.connect(env.MONGO_URI, {
      serverSelectionTimeoutMS: 8000,
    });

    console.log(`[db] connected → ${mongoose.connection.name}`);
    console.log(`[db] collection → ${Patient.collection.name}`);

    return mongoose.connection;
  } catch (error) {
    console.error('[db] connection failed:', error.message);
    throw error;
  }
}

export async function disconnectDB() {
  await mongoose.disconnect();
  console.log('[db] disconnected');
}

export default mongoose;
