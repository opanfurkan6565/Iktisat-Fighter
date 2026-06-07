// ═══════════════════════════════════════════════
// İKTİSAT FIGHTER - Karakter Verileri
// ═══════════════════════════════════════════════

const CHARACTERS = [
    {
        id: 0, name: 'Recep', nickname: 'Kurt',
        power: 5, durability: 5, speed: 4,
        specialName: 'Dekan Gücü',
        quote: 'Bura benim ve kimse alamaz kendine güvenen gelsin!',
        colors: { hair: '#1a1a1a', skin: '#d4a574', shirt: '#8b0000', pants: '#1a1a1a', shoes: '#2a2a2a', accent: '#ff2222', band: '#cc0000' },
        hairStyle: 'short'
    },
    {
        id: 1, name: 'Rıdvan', nickname: 'Dekan Fatihi',
        power: 5, durability: 4, speed: 4,
        specialName: 'Enflasyon Vuruşu',
        quote: 'Dekan ben olucam herkes beni destekliyor hatta iktisouthampton bile!',
        colors: { hair: '#2c1810', skin: '#c8a882', shirt: '#1a3a8a', pants: '#0a0a3a', shoes: '#222', accent: '#ffd700', band: '#1144aa' },
        hairStyle: 'wavy'
    },
    {
        id: 2, name: 'Şevket', nickname: 'Baba',
        power: 4, durability: 5, speed: 3,
        specialName: 'Mikro Gücü',
        quote: 'Mikroiktisat benim uzmanlık alanım!',
        colors: { hair: '#3a3a3a', skin: '#d4a574', shirt: '#2d5a27', pants: '#1a1a0a', shoes: '#3a2a1a', accent: '#44cc44', band: '#225522' },
        hairStyle: 'buzz'
    },
    {
        id: 3, name: 'Yusuf', nickname: 'Prof',
        power: 4, durability: 3, speed: 5,
        specialName: 'Basic',
        quote: 'Her şeyin temeli sağlam olmalı!',
        colors: { hair: '#1a1a2a', skin: '#c8a882', shirt: '#1a1a4a', pants: '#2a2a3a', shoes: '#1a1a1a', accent: '#aaaaff', band: '#3333aa' },
        hairStyle: 'neat'
    },
    {
        id: 4, name: 'Ali Rıza', nickname: 'Tilki',
        power: 3, durability: 3, speed: 5,
        specialName: 'Ekonometri Vuruşu',
        quote: 'Rakamlar ve veriler asla yalan söylemez!',
        colors: { hair: '#32027aff', skin: '#d4a574', shirt: '#cc6600', pants: '#5a3a1a', shoes: '#3a2a1a', accent: '#ff8800', band: '#aa5500' },
        hairStyle: 'spiky'
    },
    {
        id: 5, name: 'Erhan', nickname: 'Fırtına',
        power: 3, durability: 4, speed: 4,
        specialName: 'Makro Gücü',
        quote: 'Makro dengeleri bozmaya geldim!',
        colors: { hair: '#2a2a3a', skin: '#c8a882', shirt: '#4a4a5a', pants: '#2a2a3a', shoes: '#1a1a2a', accent: '#44ccff', band: '#2266aa' },
        hairStyle: 'short'
    },
    {
        id: 6, name: 'Mehmet Emin', nickname: 'Gölge',
        power: 4, durability: 2, speed: 5,
        specialName: 'Maliye Yumruğu',
        quote: 'Maliye politikalarını baştan yazacağım!',
        colors: { hair: '#0a0a1a', skin: '#d4a574', shirt: '#2a1a3a', pants: '#1a0a2a', shoes: '#0a0a1a', accent: '#aa44ff', band: '#6622aa' },
        hairStyle: 'long'
    },
    {
        id: 7, name: 'Ferhat', nickname: 'Tank',
        power: 3, durability: 5, speed: 2,
        specialName: 'Maks Fayda Vuruşu',
        quote: 'Bu dövüşten maksimum faydayı alacağım!',
        colors: { hair: '#3a2a1a', skin: '#c8a882', shirt: '#3a5a3a', pants: '#2a3a2a', shoes: '#2a2a1a', accent: '#88aa44', band: '#446622' },
        hairStyle: 'buzz'
    },
    {
        id: 8, name: 'Seydi', nickname: 'Kaya',
        power: 2, durability: 5, speed: 3,
        specialName: 'Hukuk Gücü',
        quote: 'Burada kanunlar benden sorulur!',
        colors: { hair: '#4a3a2a', skin: '#d4a574', shirt: '#6a5a4a', pants: '#4a3a2a', shoes: '#3a2a1a', accent: '#ccaa77', band: '#886644' },
        hairStyle: 'wavy'
    }
];

// ═══════════════════════════════════════════════
// GİZLİ BOSS - Seçim ekranında GÖRÜNMEZ!
// ═══════════════════════════════════════════════
const ABDULKADIR = {
    id: 99, name: 'Abdulkadir', nickname: 'Gizli Boss',
    power: 4, durability: 9, speed: 1,
    specialName: 'Dekan Tokatı',
    quote: 'Güç ve katık benim, dekanlık da benim olacak!',
    colors: { hair: '#1a1a1a', skin: '#d4a574', shirt: '#8B4513', pants: '#2a2a1a', shoes: '#1a1a0a', accent: '#ff4444', band: '#660000' },
    hairStyle: 'buzz',
    scale: 2,
    fat: true
};
