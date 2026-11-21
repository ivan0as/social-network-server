const Router = require('express')
const router = new Router()
const confirmFriendRouter = require('./confirmFriendRouter')
const dialogsRouter = require('./dialogsRouter')
const friendsRouter = require('./friendsRouter')
const likesRouter = require('./likesRouter')
const messagesRouter = require('./messagesRouter')
const postRouter = require('./postRouter')
const userRouter = require('./userRouter')

router.use('/confirmFriend', confirmFriendRouter)
router.use('/dialogs', dialogsRouter)
router.use('/friends', friendsRouter)
router.use('/likes', likesRouter)
router.use('/messages', messagesRouter)
router.use('/post', postRouter)
router.use('/user', userRouter)

module.exports = router








