import { NormalizedDatasetRow } from './csv';

/**
 * Illustrative sample dataset used STRICTLY for Demo Mode when no real
 * user-uploaded used-laptop dataset has been trained yet.
 * Never reported as genuine market performance.
 */
export const DEMO_SAMPLE_ROWS: NormalizedDatasetRow[] = [
  { brand: 'Dell', ageYears: 1, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 41000, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 33500, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 3, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 28500, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 4, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 21500, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 5, processorBrand: 'Intel', processorSeries: 'Core i3', ramGb: 4, storageType: 'HDD', storageGb: 1024, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 13500, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 52000, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 3, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 1024, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 45500, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 6, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'HDD', storageGb: 512, graphicsType: 'Integrated', condition: 'Poor', resalePriceInr: 14000, priceType: 'illustrative_sample' },

  { brand: 'HP', ageYears: 1, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 42500, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 2, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 36500, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 34000, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 3, processorBrand: 'Intel', processorSeries: 'Core i3', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 20500, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 4, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 22500, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 1, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 1024, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 64000, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 3, processorBrand: 'AMD', processorSeries: 'Ryzen 7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 44000, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 5, processorBrand: 'Intel', processorSeries: 'Core i3', ramGb: 4, storageType: 'HDD', storageGb: 1024, graphicsType: 'Integrated', condition: 'Poor', resalePriceInr: 11500, priceType: 'illustrative_sample' },

  { brand: 'Lenovo', ageYears: 1, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 43000, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 2, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 30500, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 4, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 24500, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 3, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 43500, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 5, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 18500, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 2, processorBrand: 'AMD', processorSeries: 'Ryzen 7', ramGb: 16, storageType: 'SSD', storageGb: 1024, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 56000, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 6, processorBrand: 'Intel', processorSeries: 'Core i3', ramGb: 4, storageType: 'HDD', storageGb: 512, graphicsType: 'Integrated', condition: 'Poor', resalePriceInr: 10500, priceType: 'illustrative_sample' },

  { brand: 'Apple', ageYears: 1, processorBrand: 'Apple', processorSeries: 'Apple M-series', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 68000, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 2, processorBrand: 'Apple', processorSeries: 'Apple M-series', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 57500, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 3, processorBrand: 'Apple', processorSeries: 'Apple M-series', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 48000, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 2, processorBrand: 'Apple', processorSeries: 'Apple M-series', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 79000, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 3, processorBrand: 'Apple', processorSeries: 'Apple M-series', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 65000, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 4, processorBrand: 'Apple', processorSeries: 'Apple M-series', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 39000, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 1, processorBrand: 'Apple', processorSeries: 'Apple M-series', ramGb: 32, storageType: 'SSD', storageGb: 1024, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 122000, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 5, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 31000, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 6, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 128, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 22000, priceType: 'illustrative_sample' },

  { brand: 'ASUS', ageYears: 1, processorBrand: 'AMD', processorSeries: 'Ryzen 7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 61000, priceType: 'illustrative_sample' },
  { brand: 'ASUS', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 44000, priceType: 'illustrative_sample' },
  { brand: 'ASUS', ageYears: 3, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 34500, priceType: 'illustrative_sample' },
  { brand: 'ASUS', ageYears: 4, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 21000, priceType: 'illustrative_sample' },
  { brand: 'ASUS', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i9', ramGb: 32, storageType: 'SSD', storageGb: 1024, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 89000, priceType: 'illustrative_sample' },
  { brand: 'ASUS', ageYears: 5, processorBrand: 'AMD', processorSeries: 'Ryzen 3', ramGb: 8, storageType: 'HDD', storageGb: 1024, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 14500, priceType: 'illustrative_sample' },

  { brand: 'Acer', ageYears: 1, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 42000, priceType: 'illustrative_sample' },
  { brand: 'Acer', ageYears: 2, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 27000, priceType: 'illustrative_sample' },
  { brand: 'Acer', ageYears: 3, processorBrand: 'Intel', processorSeries: 'Core i3', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 18500, priceType: 'illustrative_sample' },
  { brand: 'Acer', ageYears: 4, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'HDD', storageGb: 1024, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 16500, priceType: 'illustrative_sample' },
  { brand: 'Acer', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 46000, priceType: 'illustrative_sample' },
  { brand: 'Acer', ageYears: 6, processorBrand: 'Intel', processorSeries: 'Core i3', ramGb: 4, storageType: 'HDD', storageGb: 512, graphicsType: 'Integrated', condition: 'Poor', resalePriceInr: 9500, priceType: 'illustrative_sample' },

  { brand: 'MSI', ageYears: 1, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 1024, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 72000, priceType: 'illustrative_sample' },
  { brand: 'MSI', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 46500, priceType: 'illustrative_sample' },
  { brand: 'MSI', ageYears: 3, processorBrand: 'AMD', processorSeries: 'Ryzen 7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 45000, priceType: 'illustrative_sample' },
  { brand: 'MSI', ageYears: 4, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Fair', resalePriceInr: 36000, priceType: 'illustrative_sample' },
  { brand: 'MSI', ageYears: 2, processorBrand: 'AMD', processorSeries: 'Ryzen 9', ramGb: 32, storageType: 'SSD', storageGb: 1024, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 86000, priceType: 'illustrative_sample' },

  { brand: 'Samsung', ageYears: 1, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 49000, priceType: 'illustrative_sample' },
  { brand: 'Samsung', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 44500, priceType: 'illustrative_sample' },
  { brand: 'Samsung', ageYears: 3, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 28000, priceType: 'illustrative_sample' },

  { brand: 'Other', ageYears: 2, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 24000, priceType: 'illustrative_sample' },
  { brand: 'Other', ageYears: 4, processorBrand: 'AMD', processorSeries: 'Ryzen 3', ramGb: 8, storageType: 'SSD', storageGb: 256, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 15500, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 0.5, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 58000, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 0.5, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 47500, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 0.5, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Excellent', resalePriceInr: 46000, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 2.5, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 35000, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 3.5, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 25500, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 3, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 31500, priceType: 'illustrative_sample' },
  { brand: 'ASUS', ageYears: 1.5, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 51000, priceType: 'illustrative_sample' },
  { brand: 'Acer', ageYears: 3.5, processorBrand: 'AMD', processorSeries: 'Ryzen 5', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Fair', resalePriceInr: 29500, priceType: 'illustrative_sample' },
  { brand: 'Apple', ageYears: 2.5, processorBrand: 'Apple', processorSeries: 'Apple M-series', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Integrated', condition: 'Good', resalePriceInr: 70000, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 5, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Fair', resalePriceInr: 31000, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 4.5, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'HDD', storageGb: 1024, graphicsType: 'Integrated', condition: 'Fair', resalePriceInr: 17000, priceType: 'illustrative_sample' },
  { brand: 'Lenovo', ageYears: 1.5, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 32, storageType: 'SSD', storageGb: 1024, graphicsType: 'Dedicated', condition: 'Excellent', resalePriceInr: 78000, priceType: 'illustrative_sample' },
  { brand: 'MSI', ageYears: 5, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'SSD', storageGb: 512, graphicsType: 'Dedicated', condition: 'Fair', resalePriceInr: 28000, priceType: 'illustrative_sample' },
  { brand: 'ASUS', ageYears: 3, processorBrand: 'Intel', processorSeries: 'Core i7', ramGb: 16, storageType: 'SSD', storageGb: 1024, graphicsType: 'Dedicated', condition: 'Good', resalePriceInr: 49500, priceType: 'illustrative_sample' },
  { brand: 'Dell', ageYears: 7, processorBrand: 'Intel', processorSeries: 'Core i3', ramGb: 4, storageType: 'HDD', storageGb: 512, graphicsType: 'Integrated', condition: 'Poor', resalePriceInr: 8500, priceType: 'illustrative_sample' },
  { brand: 'HP', ageYears: 7, processorBrand: 'Intel', processorSeries: 'Core i5', ramGb: 8, storageType: 'HDD', storageGb: 512, graphicsType: 'Integrated', condition: 'Poor', resalePriceInr: 11000, priceType: 'illustrative_sample' },
];
