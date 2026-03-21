import 'dotenv/config';
import { Hono } from 'hono';
import { requireAuth } from '../middleware/auth.js';
import { S3Client, PutObjectCommand } from '@aws-sdk/client-s3';

const app = new Hono<{ Variables: { user: any, session: any } }>();

app.use('*', requireAuth);

app.post('/image', async (c) => {
  const user = c.get('user');
  
  // Parseo MultiPart nativo de Hono
  const body = await c.req.parseBody();
  const file = body['file'] as File | undefined;

  if (!file) {
    return c.json({ error: 'No se envió ninguna imagen (campo file requerido)' }, 400);
  }

  try {
    const s3Client = new S3Client({
        region: process.env.S3_REGION || 'us-east-1',
        endpoint: process.env.S3_ENDPOINT, // Ej: http://rustfs.tuhomelab:8000
        credentials: {
          accessKeyId: process.env.S3_ACCESS_KEY_ID || '',
          secretAccessKey: process.env.S3_SECRET_ACCESS_KEY || '',
        },
        forcePathStyle: true, // IMPORTANTISIMO para RustFS/MinIO
    });

    const bucket = process.env.S3_BUCKET || 'recipe-images';
    const publicUrlPrefix = process.env.S3_PUBLIC_URL_PREFIX || `${process.env.S3_ENDPOINT}/${bucket}`;
    
    const fileExt = file.name.split('.').pop();
    const fileName = `${user.id}/${Date.now()}-${Math.round(Math.random() * 1000)}.${fileExt}`;
    
    // Convertir el File (Standard API) a ArrayBuffer para Node.js
    const arrayBuffer = await file.arrayBuffer();
    const buffer = Buffer.from(arrayBuffer);

    const command = new PutObjectCommand({
      Bucket: bucket,
      Key: fileName,
      Body: buffer,
      ContentType: file.type,
      // Opcional: ACL: 'public-read' (Dependiendo cómo configuraste el bucket RustFS)
    });

    await s3Client.send(command);

    // Retorna la URL generada
    const publicUrl = `${publicUrlPrefix}/${fileName}`;

    return c.json({ url: publicUrl });

  } catch (error: any) {
    console.error('Error subiendo imagen S3:', error);
    return c.json({ error: error.message }, 500);
  }
});

export default app;
