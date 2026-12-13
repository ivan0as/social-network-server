const Router = require('express')
const router = new Router()
const postController = require('../controllers/postController')
const authMiddleware = require('../middleware/authMiddleware')

router.post('/', authMiddleware, postController.create)
router.get('/:id', authMiddleware, postController.getOne)
router.get('/', authMiddleware, postController.getAllPostFriends)

module.exports = router