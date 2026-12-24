// テストは「夜のお休みタイム」にかからないよう、いまが昼の12時ごろになる時間帯（タイムゾーン）で開く
const o = (12 - new Date().getUTCHours() + 24) % 24 > 12 ? (12 - new Date().getUTCHours() + 24) % 24 - 24 : (12 - new Date().getUTCHours() + 24) % 24;
export const DAY_TZ = o === 0 ? "Etc/GMT" : o > 0 ? `Etc/GMT-${o}` : `Etc/GMT+${-o}`;
