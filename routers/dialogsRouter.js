const Router = require('express')
const router = new Router()
const dialogsController = require('../controllers/dialogsController')
const authMiddleware = require('../middleware/authMiddleware')

router.get('/', authMiddleware, dialogsController.getAll)

module.exports = router