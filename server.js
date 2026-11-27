import dotenv from 'dotenv';
dotenv.config();
import express from "express";
import cors from 'cors';
import router from './routes/Routes.js';

const app = express();
app.use(express.json());
app.use(express.urlencoded({ extended: true }));
app.use(cors());
app.use(router);

app.listen(8080);
