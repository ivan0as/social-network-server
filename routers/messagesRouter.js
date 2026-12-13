const Router = require('express')
const router = new Router()
const messagesController = require('../controllers/messagesController')
const authMiddleware = require('../middleware/authMiddleware')

router.get('/:id', authMiddleware, messagesController.getAll)
router.post('/:id', authMiddleware, messagesController.create)

module.exports = router