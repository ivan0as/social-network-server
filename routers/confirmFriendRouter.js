const Router = require('express')
const router = new Router()
const confirmFriendController = require('../controllers/confirmFriendController')
const authMiddleware = require('../middleware/authMiddleware')

router.get('/', authMiddleware, confirmFriendController.getAll)
router.post('/request_friendship', authMiddleware, confirmFriendController.request)
router.post('/acceptance/:id', authMiddleware, confirmFriendController.acceptance)
router.delete('/acceptance/:id', authMiddleware, confirmFriendController.deleteApplication)

module.exports = router