const Router = require('express')
const router = new Router()
const confirmFriendController = require('../controllers/confirmFriendController')
const AuthMiddleware = require('../middleware/authMiddleware')

router.get('/', AuthMiddleware, confirmFriendController.getAll)
router.post('/request_friendship', AuthMiddleware, confirmFriendController.request)
router.post('/acceptance/:id', AuthMiddleware, confirmFriendController.acceptance)
router.delete('/acceptance/:id', AuthMiddleware, confirmFriendController.deleteApplication)

module.exports = router