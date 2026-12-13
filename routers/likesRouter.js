const Router = require('express')
const router = new Router()
const likesController = require('../controllers/likesController')
const authMiddleware = require('../middleware/authMiddleware')

router.post('/:postId', authMiddleware, likesController.create)
router.get('/:postId', authMiddleware, likesController.getOne)
router.delete('/:postId', authMiddleware, likesController.delete)

module.exports = router