const Receipt = require('../models/Receipt');

const getDashboardStats = async (req, res, next) => {
  try {
    const [summaryAgg, recentReceipts] = await Promise.all([
      Receipt.aggregate([
        {
          $group: {
            _id: '$transaction.type',
            count: { $sum: 1 },
            agreedTotal: { $sum: '$transaction.agreedAmount' },
            receivedTotal: { $sum: '$transaction.amountReceived' },
            balanceTotal: { $sum: '$transaction.balanceAmount' },
          },
        },
      ]),
      Receipt.find({})
        .sort({ receiptDate: -1, createdAt: -1 })
        .limit(5)
        .lean(),
    ]);

    const statsByType = {
      Sale: { count: 0, agreedTotal: 0, receivedTotal: 0, balanceTotal: 0 },
      Purchase: { count: 0, agreedTotal: 0, receivedTotal: 0, balanceTotal: 0 },
      Exchange: { count: 0, agreedTotal: 0, receivedTotal: 0, balanceTotal: 0 },
    };

    let totalReceipts = 0;
    let totalTransactionsAmount = 0;
    let totalAmountReceived = 0;
    let totalBalancePending = 0;

    for (const item of summaryAgg) {
      if (statsByType[item._id]) {
        statsByType[item._id] = {
          count: item.count,
          agreedTotal: item.agreedTotal,
          receivedTotal: item.receivedTotal,
          balanceTotal: item.balanceTotal,
        };
      }
      totalReceipts += item.count;
      totalTransactionsAmount += item.agreedTotal;
      totalAmountReceived += item.receivedTotal;
      totalBalancePending += item.balanceTotal;
    }

    const latestTransactions = recentReceipts.map((r) => ({
      _id: r._id,
      receiptNumber: r.receiptNumber,
      receiptDate: r.receiptDate,
      type: r.transaction.type,
      agreedAmount: r.transaction.agreedAmount,
      amountReceived: r.transaction.amountReceived,
      balanceAmount: r.transaction.balanceAmount,
      paymentMode: r.transaction.paymentMode,
      vehicleLabel: `${r.vehicle.make} ${r.vehicle.model} (${r.vehicle.registrationNumber})`,
      partyName: r.transaction.type === 'Purchase' ? r.seller.name : r.buyer.name,
    }));

    return res.status(200).json({
      success: true,
      stats: {
        totalReceipts,
        totalSales: statsByType.Sale.count,
        totalSalesAmount: statsByType.Sale.agreedTotal,
        totalPurchases: statsByType.Purchase.count,
        totalPurchasesAmount: statsByType.Purchase.agreedTotal,
        totalExchanges: statsByType.Exchange.count,
        totalTransactionsAmount,
        totalAmountReceived,
        totalBalancePending,
      },
      recentReceipts,
      latestTransactions,
    });
  } catch (error) {
    next(error);
  }
};

module.exports = { getDashboardStats };
