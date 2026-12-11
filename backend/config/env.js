import dotenv from 'dotenv';

dotenv.config();

const rawOrigins = process.env.CORS_ORIGIN || 'http://localhost:5173,http://localhost:3000';

const env = {
    PORT: Number(process.env.PORT) || 5000,
    MONGO_URI: process.env.MONGO_URI || 'mongodb+srv://Abimbola2003:Abimbola2003@kalixy.u0jcskt.mongodb.net/medtrack',
};

export default env;
