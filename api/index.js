const express = require('express');
const mongoose = require('mongoose');
const cors = require('cors');

const app = express();

app.use(cors({ origin: ['https://carters.com.uy', 'https://www.carters.com.uy', 'https://cartuytest.fenicio.com.uy'] }));
app.use(express.json());

const connectDB = async () => {
  if (!process.env.MONGODB_URI) {
    throw new Error('MONGODB_URI no está definida');
  }

  if (mongoose.connection.readyState === 1) return;

  // Reutiliza la misma conexión entre invocaciones de Vercel y limita el pool
  // para no agotar el límite de conexiones del cluster de Atlas.
  if (!global._mongoosePromise) {
    global._mongoosePromise = mongoose.connect(process.env.MONGODB_URI, {
      maxPoolSize: 5,
      minPoolSize: 0,
      maxIdleTimeMS: 10000,
      serverSelectionTimeoutMS: 5000
    }).catch((err) => {
      global._mongoosePromise = null;
      throw err;
    });
  }
  await global._mongoosePromise;
};

// Las reseñas importadas guardan created_at como texto "d/m/aaaa H:MM" (hora Argentina).
// Las creadas desde el sitio lo guardan como Date. Se normaliza todo a Date.
const parseFecha = (v) => {
  if (v instanceof Date) return v;
  if (typeof v === 'string') {
    const m = v.match(/^(\d{1,2})\/(\d{1,2})\/(\d{4})(?:\s+(\d{1,2}):(\d{2}))?/);
    if (m) {
      const [, d, mo, y, h = '0', mi = '0'] = m;
      return new Date(Date.UTC(+y, +mo - 1, +d, +h + 3, +mi));
    }
    const f = new Date(v);
    if (!isNaN(f)) return f;
  }
  return null;
};

const ReviewSchema = new mongoose.Schema({
  sku: { type: String, required: true, trim: true, index: true },
  reviewer_name: { type: String, required: true, trim: true },
  rating: { type: Number, required: true, min: 1, max: 5 },
  title: { type: String, trim: true, maxlength: 120 },
  body: { type: String, required: true, trim: true, maxlength: 2000 },
  verified: { type: Boolean, default: false },
  created_at: { type: Date, default: Date.now }
}, {
  versionKey: false,
  collection: 'reviews' // <-- AGREGA ESTA LÍNEA AQUÍ
});

const Review = mongoose.models.Review || mongoose.model('Review', ReviewSchema);

app.get('/api/reviews/:sku', async (req, res) => {
  try {
    await connectDB();
    const docs = await Review.collection
      .find({ sku: String(req.params.sku), rating: { $gte: 4 } })
      .project({ sku: 1, reviewer_name: 1, rating: 1, title: 1, body: 1, verified: 1, created_at: 1 })
      .limit(500)
      .toArray();
    const reviews = docs
      .map((d) => ({ ...d, created_at: parseFecha(d.created_at) }))
      .sort((a, b) => (b.created_at || 0) - (a.created_at || 0));
    res.json(reviews);
  } catch (error) {
    res.status(500).json({ error: 'Error obteniendo reseñas' });
  }
});

app.post('/api/reviews', async (req, res) => {
  try {
    await connectDB();

    const { sku, reviewer_name, rating, title, body } = req.body;

    const newReview = new Review({
      sku,
      reviewer_name,
      rating,
      title,
      body
    });

    await newReview.save();

    res.status(201).json(newReview);
  } catch (error) {
    if (error.name === 'ValidationError') {
      return res.status(400).json({
        error: 'Datos inválidos',
        details: error.message
      });
    }

    res.status(500).json({ error: 'Error al guardar la reseña' });
  }
});

app.get('/api/test', async (req, res) => {
  try {
    res.status(200).json({ message: 'Test exitoso' });
  } catch (error) {
    res.status(500).json({ error: 'Error test' });
  }
});

app.get('/api/testdb', async (req, res) => {
  try {
    await connectDB();
    res.status(200).json({ 
      message: 'Test exitoso', 
      database_name: mongoose.connection.name // Te dirá 'carters' o 'test'
    });
  } catch (error) {
    res.status(500).json({ error: 'Error test' });
  }
});


module.exports = app;