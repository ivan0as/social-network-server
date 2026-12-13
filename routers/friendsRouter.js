const Router = require('express')
const router = new Router()
const friendsController = require('../controllers/friendsController')
const authMiddleware = require('../middleware/authMiddleware')

router.get('/', authMiddleware, friendsController.getAll)
router.delete('/:id', authMiddleware, friendsController.deleteFriend)

module.exports = router