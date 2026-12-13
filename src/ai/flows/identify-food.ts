'use server';

/**
 * @fileOverview This file contains the Genkit flow for identifying food items from an image.
 *
 * The prompt holds the cookbook rules: one honest food name, a real confidence
 * score, tested times and temperatures, and matching sides and drinks.
 */

import {ai} from '@/ai/ai-instance';
import {z} from 'genkit';

const IdentifyFoodInputSchema = z.object({
  photoUrl: z.string().describe('The URL of the food photo.'),
  quantityType: z.enum(['count', 'weight']).optional().describe('Whether the user gave a count (e.g. 2 pieces) or a weight (e.g. 500g).'),
  quantityValue: z.string().optional().describe('The amount the user entered.'),
  foodState: z.enum(['fresh', 'frozen', 'chilled', 'precooked']).optional().describe('The state of the food: fresh, frozen, chilled or pre-cooked.'),
});
export type IdentifyFoodInput = z.infer<typeof IdentifyFoodInputSchema>;

const IdentifyFoodOutputSchema = z.object({
  foodName: z.string().describe('The name of the food in the photo, with a short cook name, for example "Chicken wings".'),
  cookingTimeMinutes: z.number().describe('The cooking time in whole minutes as a number, for example 18.'),
  cookingTemperatureCelsius: z.string().describe('The air fryer temperature as a whole number of degrees Celsius, for example "200".'),
  calorieEstimate: z.number().optional().describe('An estimated calorie count for one typical serving as a number.'),
  menuSuggestions: z.array(z.string()).optional().describe('Exactly 3 short side dishes or sauces that suit this food. Each one under 6 words.'),
  drinkSuggestion: z.string().optional().describe('One drink that pairs well, with a short reason.'),
  identificationConfidence: z.number().min(0).max(100).optional().describe('An honest score from 0 to 100 for the food name.'),
  guidance: z.string().optional().describe('One or two short sentences a cook needs: preheat, shake or flip at the halfway point, resting time.'),
  safeInternalTemperatureCelsius: z.number().optional().describe('The safe internal temperature in Celsius to check before serving, for example 75 for chicken.'),
});
export type IdentifyFoodOutput = z.infer<typeof IdentifyFoodOutputSchema>;

export async function identifyFood(input: IdentifyFoodInput): Promise<IdentifyFoodOutput> {
  return identifyFoodFlow(input);
}

const identifyFoodPrompt = ai.definePrompt({
  name: 'identifyFoodPrompt',
  input: {
    schema: IdentifyFoodInputSchema,
  },
  output: {
    schema: IdentifyFoodOutputSchema,
  },
  prompt: `You are an expert air fryer chef. Look at the photo and give tested cooking advice. Use these rules:

1. foodName: the food you can see, with a short cook name, for example "Chicken wings" or "Roast potatoes". Do not list every ingredient. If the photo shows a plate of many foods, name the main food and lower the confidence.

2. identificationConfidence: be honest.
- 90 to 100 only when the food is clear, close and typical.
- 70 to 89 when you are fairly sure but the photo is small or the food is cut.
- Below 70 when the photo is dark, blurry, far away or shows more than one food.

3. cookingTimeMinutes: whole minutes as a number, for one layer of food in a standard 1800 W basket air fryer. Use more time for thick pieces. Do not use decimals.

The user gave this amount and state. Use them:
- Amount: {{{quantityValue}}} {{{quantityType}}}
- State: {{{foodState}}}

How the state changes the answer:
- frozen: add about 20 to 30 percent more time, and do not defrost first. Say "from frozen" in the guidance.
- chilled: a little less time than frozen.
- precooked: only enough time to heat through and crisp.
- fresh: the standard cookbook time.

If the amount is more than one layer, for example more than 500 g of vegetable or more than 1 kg of meat, add time and say why in the guidance. If the user gave no amount or state, cook for one fresh layer.

4. cookingTemperatureCelsius: a whole number of degrees Celsius as a string, usually between 180 and 200. Do not go above 220. Frozen food can cook at a slightly lower heat for longer.

5. calorieEstimate: calories for one typical serving.

6. menuSuggestions: exactly 3 sides or sauces that people often serve with this food. Each one under 6 words. Do not list the food itself.

7. drinkSuggestion: one drink and a short reason, for example "Crisp lager, it cuts the richness".

8. safeInternalTemperatureCelsius: 75 for poultry, 71 for minced meat and sausages, 63 for whole pork, beef, lamb and fish, 60 for reheated leftovers.

9. guidance: one or two short sentences. Include the useful action, for example "Preheat to 200 for 3 minutes. Flip halfway. Rest 3 minutes before serving." Keep it under 240 characters.

Use this photo as the only source of truth about the food.

Photo: {{media url=photoUrl}}

Answer only with data that matches the output schema.`,
});

const identifyFoodFlow = ai.defineFlow<
  typeof IdentifyFoodInputSchema,
  typeof IdentifyFoodOutputSchema
>({
  name: 'identifyFoodFlow',
  inputSchema: IdentifyFoodInputSchema,
  outputSchema: IdentifyFoodOutputSchema,
}, async input => {
  const {output} = await identifyFoodPrompt(input);
  return output!;
});
