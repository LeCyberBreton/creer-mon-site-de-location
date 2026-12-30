// Drawn for this application. The films have no sound.
import citySmall from './arrivals/city.jpg';
import city from './arrivals/city.mp4';
import countrySmall from './arrivals/country.jpg';
import country from './arrivals/country.mp4';
import mountainSmall from './arrivals/mountain.jpg';
import mountain from './arrivals/mountain.mp4';
import seaSmall from './arrivals/sea.jpg';
import sea from './arrivals/sea.mp4';
import snowSmall from './arrivals/snow.jpg';
import snow from './arrivals/snow.mp4';

export const FILES: Record<string, { film: string; still: string } | undefined> = {
  sea: { film: sea, still: seaSmall },
  mountain: { film: mountain, still: mountainSmall },
  snow: { film: snow, still: snowSmall },
  country: { film: country, still: countrySmall },
  city: { film: city, still: citySmall },
};
