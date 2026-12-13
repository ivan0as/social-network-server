const Router = require('express')
const router = new Router()
const dialogsController = require('../controllers/dialogsController')
const AuthMiddleware = require('../middleware/authMiddleware')

router.get('/', AuthMiddleware, dialogsController.getAll)

module.exports = router