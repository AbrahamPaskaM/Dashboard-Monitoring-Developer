// routes/userRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const role = require('../middlewares/roleMiddleware');
const user = require('../controllers/userController');

// Semua endpoint user memerlukan autentikasi
router.use(auth);

router.get('/me',  user.getProfile);        // Profil sendiri
router.get('/',    user.getAll);             // Daftar semua user
router.get('/:id', user.getById);           // Detail user

router.put('/:id', user.update);            // Update (self atau tech_lead)

// Endpoint khusus untuk Tech Lead mengubah role anggota
router.put('/:id/role', role(['tech_lead']), user.updateRole);

// Hanya tech_lead yang bisa deactivate user
router.delete('/:id', role(['tech_lead']), user.delete);

module.exports = router;
