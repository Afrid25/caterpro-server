import { sendSuccess } from '../../utils/sendSuccess.js'
import { Booking, CLOSED_STATUSES } from '../booking/model.js'
import { notFound } from './controller.js'
import { Package } from './model.js'
import { buildListFilter, findPage, NEWEST_FIRST, publicPackageFilter, SORTS } from './queries.js'
import { toCards, toPackages } from './view.js'

const FEATURED_COUNT = 8

export async function listPackages(req, res) {
  const { sort, page, limit, ...filters } = req.valid.query
  const [visible, chosen] = await Promise.all([publicPackageFilter(), buildListFilter(filters)])

  const { packages, meta } = await findPage(
    { ...visible, isAvailable: true, ...chosen },
    { sort: SORTS[sort], page, limit },
  )
  sendSuccess(res, await toCards(packages), { meta })
}

// Most booked first, then newest. A rejected or cancelled request says nothing about a package.
export async function listFeaturedPackages(req, res) {
  const filter = { ...await publicPackageFilter(), isAvailable: true }
  const packages = await Package.aggregate([
    { $match: filter },
    { $lookup: {
      from: Booking.collection.name,
      localField: '_id',
      foreignField: 'package',
      pipeline: [{ $match: { status: { $nin: CLOSED_STATUSES } } }, { $project: { _id: 1 } }],
      as: 'bookings',
    } },
    { $addFields: { bookingCount: { $size: '$bookings' } } },
    { $sort: { bookingCount: -1, ...NEWEST_FIRST } },
    { $limit: FEATURED_COUNT },
  ])
  sendSuccess(res, await toCards(packages))
}

// A package that is not available still opens, so a shared link explains why it cannot be booked.
export async function getPackage(req, res) {
  const item = await Package.findOne({ ...await publicPackageFilter(), _id: req.valid.params.id }).lean()
  if (!item) throw notFound()

  const [view] = await toPackages([item])
  sendSuccess(res, view)
}
