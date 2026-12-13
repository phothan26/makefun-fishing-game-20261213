// auction-house.js — the harbour auction: kept fish become lots, named
// buyers bid against each other, and the player drops the hammer.
// Greed is the mechanic: every second the price climbs, patience drains,
// and if it empties the room walks and the lot sells for a pittance.

import { BUYERS } from './species-and-market.js';

export function makeAuction(lots, population, rand) {
  return {
    lots, // caught fish kept for sale, in order
    lotIndex: 0,
    price: 0,
    leader: null,
    patience: 1,
    tick: 0,
    sold: [], // {fish, price, buyer, walked}
    population,
    rand,
    message: 'The shed fills. Lanterns up!',
    fever: 1 + population * 0.03, // released fish make the room generous
  };
}

export function currentLot(auction) {
  return auction.lots[auction.lotIndex] || null;
}

export function startLot(auction) {
  const lot = currentLot(auction);
  if (!lot) return;
  auction.price = Math.max(1, Math.round(lot.value * 0.45));
  auction.leader = null;
  auction.patience = 1;
  auction.tick = 0;
  auction.message = `Lot ${auction.lotIndex + 1}: ${lot.species.name}, ${lot.kg} kg. Opening ${auction.price} coins!`;
}

// One bidding beat. Returns 'bid', 'walked' or null.
export function auctionBeat(auction) {
  const lot = currentLot(auction);
  if (!lot) return null;
  const ceiling = lot.value * auction.fever;
  const eager = BUYERS.filter((b) => b !== auction.leader);
  const bidder = eager[Math.floor(auction.rand() * eager.length)];
  const loves = bidder.loves.includes(lot.species.id);
  const limit = ceiling * bidder.appetite * (loves ? 1.3 : 1);
  // Patience drains faster once the price passes honest value.
  const greed = auction.price / Math.max(1, ceiling);
  auction.patience -= (0.028 + Math.max(0, greed - 0.8) * 0.11) / bidder.patience;
  if (auction.patience <= 0) {
    const walkedPrice = Math.max(1, Math.round(auction.price * 0.35));
    auction.sold.push({ fish: lot, price: walkedPrice, buyer: 'the room walked', walked: true });
    auction.message = `Too greedy! The room walks — ${lot.species.name} goes for ${walkedPrice}.`;
    auction.lotIndex += 1;
    startLot(auction);
    return 'walked';
  }
  if (auction.price < limit) {
    const step = Math.max(1, Math.round(lot.value * (0.05 + auction.rand() * 0.09)));
    auction.price += step;
    auction.leader = bidder;
    auction.message = loves
      ? `${bidder.name} wants it badly: ${auction.price} coins!`
      : `${bidder.name} bids ${auction.price} coins.`;
    return 'bid';
  }
  auction.message = 'The room holds its breath… hammer it, or risk one more bid?';
  return null;
}

// The player drops the hammer at the current price.
export function hammerLot(auction) {
  const lot = currentLot(auction);
  if (!lot) return null;
  const buyer = auction.leader ? auction.leader.name : 'a quiet collector';
  const sale = { fish: lot, price: auction.price, buyer, walked: false };
  auction.sold.push(sale);
  auction.message = `SOLD! ${lot.species.name} to ${buyer} for ${auction.price} coins.`;
  auction.lotIndex += 1;
  startLot(auction);
  return sale;
}

export function auctionDone(auction) {
  return auction.lotIndex >= auction.lots.length;
}

export function auctionTotal(auction) {
  return auction.sold.reduce((sum, s) => sum + s.price, 0);
}

// What the day was worth, for the ledger screen.
export function dayLedger(day, auction, released) {
  const lines = [];
  if (auction) {
    for (const s of auction.sold) {
      lines.push({
        label: `${s.fish.species.name} (${s.fish.kg} kg) → ${s.buyer}`,
        amount: s.price,
        walked: s.walked,
      });
    }
  }
  for (const fish of released) {
    lines.push({
      label: `${fish.species.name} released — harbour remembers`,
      amount: 0,
      walked: false,
    });
  }
  return { day, lines, total: auction ? auctionTotal(auction) : 0 };
}

export function finalRank(coins, releasedCount, rarestRarity) {
  const score = coins + releasedCount * 25 + rarestRarity * 40;
  if (score >= 900) return { title: 'Keeper of the Pasang', score };
  if (score >= 600) return { title: 'Auction Harbour Legend', score };
  if (score >= 400) return { title: 'Tidewise Fisher', score };
  if (score >= 220) return { title: 'Lantern Fisher', score };
  return { title: 'Apprentice of the Ebb', score };
}
