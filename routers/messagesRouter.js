const Router = require('express')
const router = new Router()
const messagesController = require('../controllers/messagesController')

router.get('/:id', messagesController.getAll)
router.post('/:id', messagesController.create)

module.exports = router