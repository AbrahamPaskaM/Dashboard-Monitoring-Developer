// routes/standupRoutes.js
const express = require('express');
const router = express.Router();
const auth = require('../middlewares/authMiddleware');
const standup = require('../controllers/standupController');

// Semua endpoint standup memerlukan autentikasi
router.use(auth);

const role = require('../middlewares/roleMiddleware');

router.get('/',    standup.getAll);
router.get('/:id', standup.getById);

// tech_lead, developer, & product_owner bisa create/update/delete standup
router.post('/',      role(['tech_lead', 'developer', 'product_owner']), standup.create);
router.put('/:id',    role(['tech_lead', 'developer', 'product_owner']), standup.update);
router.delete('/:id', role(['tech_lead', 'developer', 'product_owner']), standup.delete);

module.exports = router;
