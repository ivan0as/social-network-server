const Router = require('express')
const router = new Router()
const dialogsController = require('../controllers/dialogsController')

router.get('/', dialogsController.getAll)

module.exports = router