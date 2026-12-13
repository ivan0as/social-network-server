const Router = require('express')
const router = new Router()
const messagesController = require('../controllers/messagesController')
const AuthMiddleware = require('../middleware/authMiddleware')

router.get('/:id', AuthMiddleware, messagesController.getAll)
router.post('/:id', AuthMiddleware, messagesController.create)

module.exports = router