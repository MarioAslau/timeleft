import { z } from 'zod';

const rawCountrySchema = z
  .object({
    id: z.number().nullish(),
    name: z.string().nullish(),
  })
  .nullish();

const rawCitySchema = z
  .object({
    id: z.number().nullish(),
    name: z.string().nullish(),
    country: rawCountrySchema,
  })
  .nullish();

const rawZoneSchema = z
  .object({
    id: z.number().nullish(),
    name: z.string().nullish(),
    city: rawCitySchema,
  })
  .nullish();

export const rawEventSchema = z.object({
  id: z.string().nullish(),
  type: z.string().nullish(),
  date: z.string().nullish(),
  zone: rawZoneSchema,
  booked: z.number().nullish(),
  capacity: z.number().nullish(),
  status: z.string().nullish(),
});

export type RawEvent = z.infer<typeof rawEventSchema>;
