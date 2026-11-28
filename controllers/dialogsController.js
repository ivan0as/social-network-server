const { Dialogs, User, Messages } = require('../models/models')
const ApiError = require('../error/ApiError')
const giveUserId = require('../middleware/giveUserIdMiddleware')
const { Op } = require("sequelize")
const status = require('../middleware/statusMiddleware')

class DialogsController {

    async getAll(req, res, next) {
        try {
            const userId = giveUserId(req)
            
            const dialog = await Dialogs.findAll({
                include: [
                    {
                        model: User,
                        as: 'user'
                    },
                    {
                        model: User,
                        as: 'user2'
                    },
                    {
                        model: Messages,
                        as: 'messages',
                        limit: 1,
                        separate: true,
                        order: [['createdAt', 'DESC']]
                    }
                ],
                where: {
                    [Op.or]: [
                      { userId },
                      { user2Id: userId }
                    ]
                }
            })

            const response = status(dialog)
            return res.json(response)
        } catch (e) {
            next(ApiError.badRequest(e.message))
        }
    }
}

module.exports = new DialogsController()