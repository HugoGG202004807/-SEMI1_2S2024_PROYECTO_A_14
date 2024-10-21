import { getConnection } from "../database/connection.js";
import bcrypt from 'bcrypt';
import fs from 'fs';
import path from 'path';
import { RekognitionClient,DetectLabelsCommand ,DetectTextCommand , IndexFacesCommand, DeleteFacesCommand ,CompareFacesCommand } from '@aws-sdk/client-rekognition';
import { S3Client, GetObjectCommand,PutObjectCommand,DeleteObjectCommand} from "@aws-sdk/client-s3";
import { v4 as uuidv4 } from 'uuid';
import { TranslateClient, TranslateTextCommand } from "@aws-sdk/client-translate";
import dotenv from 'dotenv';
const saltRounds = 10; 



