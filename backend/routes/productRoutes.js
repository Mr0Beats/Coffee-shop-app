const express = require('express');
const router = express.Router();
const Product = require('../models/product');
const { protect, authorizeRoles } = require('../middlewares/authMiddleware');

router.get('/', async (req, res) => {
  try {
    const products = await Product.find({ isAvailable: true });
    res.json(products);
  } catch (err) { res.status(500).json({ message: err.message }); }
});

router.post('/', protect, authorizeRoles('admin'), async (req, res) => {
  const { name, description, price, imageUrl, category } = req.body;
  try {
    const newProduct = new Product({ name, description, price, imageUrl, category });
    await newProduct.save();
    res.status(201).json(newProduct);
  } catch (err) { res.status(400).json({ message: err.message }); }
});

router.delete('/:id', protect, authorizeRoles('admin'), async (req, res, next) => {
  try {
    const deletedProduct = await Product.findByIdAndDelete(req.params.id);
    if (!deletedProduct) {
      res.status(404);
      throw new Error('Товар не знайдено');
    }
    res.json({ message: 'Товар успішно видалено' });
  } catch (err) {
    next(err);
  }
});

module.exports = router;