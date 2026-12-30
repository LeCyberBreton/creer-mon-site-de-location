// Drawn for this application. The films have no sound. Each one exists upright,
// for phones, and wide, for computers: only the one that fits is downloaded.
import citySmall from './arrivals/city.jpg';
import cityWide from './arrivals/city-wide.mp4';
import city from './arrivals/city.mp4';
import countrySmall from './arrivals/country.jpg';
import countryWide from './arrivals/country-wide.mp4';
import country from './arrivals/country.mp4';
import mountainSmall from './arrivals/mountain.jpg';
import mountainWide from './arrivals/mountain-wide.mp4';
import mountain from './arrivals/mountain.mp4';
import seaSmall from './arrivals/sea.jpg';
import seaWide from './arrivals/sea-wide.mp4';
import sea from './arrivals/sea.mp4';
import snowSmall from './arrivals/snow.jpg';
import snowWide from './arrivals/snow-wide.mp4';
import snow from './arrivals/snow.mp4';

export const FILES: Record<string, { film: string; wide: string; still: string } | undefined> = {
  sea: { film: sea, wide: seaWide, still: seaSmall },
  mountain: { film: mountain, wide: mountainWide, still: mountainSmall },
  snow: { film: snow, wide: snowWide, still: snowSmall },
  country: { film: country, wide: countryWide, still: countrySmall },
  city: { film: city, wide: cityWide, still: citySmall },
};
