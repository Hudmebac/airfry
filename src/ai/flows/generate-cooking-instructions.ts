// Use server directive is crucial for server-side functions in Next.js.
'use server';

/**
 * @fileOverview Generates cooking instructions for a given food item.
 *
 * The prompt holds the cookbook rules: standard basket air fryer, whole degrees
 * Celsius, safe internal temperatures, tested times and matching sides.
 */

import {ai} from '@/ai/ai-instance';
import {z} from 'genkit';

// Define the input schema for the flow.
const GenerateCookingInstructionsInputSchema = z.object({
  foodName: z.string().describe('The name of the food item to cook.'),
  quantityType: z.enum(['count', 'weight']).optional().describe('Whether the user specified a count (e.g. 2 pieces) or weight (e.g. 500g).'),
  quantityValue: z.string().optional().describe('The value for count or weight as entered by the user.'),
  foodState: z.enum(['fresh', 'frozen', 'chilled', 'precooked']).optional().describe('The state of the food: fresh, frozen, chilled, or pre-cooked.'),
});

export type GenerateCookingInstructionsInput = z.infer<
  typeof GenerateCookingInstructionsInputSchema
>;

// Define the output schema for the flow.
const GenerateCookingInstructionsOutputSchema = z.object({
  cookingTime: z
    .string()
    .describe('Cooking time in whole minutes for one layer of food, for example "18" or "18-22".'),
  cookingTemperatureCelsius: z
    .string()
    .describe('Air fryer temperature as a whole number of degrees Celsius, for example "200" or "180-200".'),
  calorieEstimate: z
    .number()
    .optional()
    .describe('An estimated calorie count for one typical serving as a number.'),
  menuSuggestions: z
    .array(z.string())
    .optional()
    .describe('Exactly 3 short side dishes or sauces that suit this food. Each one under 6 words.'),
  drinkSuggestion: z
    .string()
    .optional()
    .describe('One drink that pairs well, with a short reason.'),
  guidance: z
    .string()
    .optional()
    .describe('One or two short sentences a cook needs: preheat, shake or flip at the halfway point, resting time.'),
  safeInternalTemperatureCelsius: z
    .number()
    .optional()
    .describe('The safe internal temperature in Celsius to check before serving, for example 75 for chicken.'),
});

export type GenerateCookingInstructionsOutput = z.infer<
  typeof GenerateCookingInstructionsOutputSchema
>;

// Exported function to generate cooking instructions.
export async function generateCookingInstructions(
  input: GenerateCookingInstructionsInput
): Promise<GenerateCookingInstructionsOutput> {
  return generateCookingInstructionsFlow(input);
}

// Define the prompt for the flow.
const cookingInstructionsPrompt = ai.definePrompt({
  name: 'cookingInstructionsPrompt',
  input: {
    schema: GenerateCookingInstructionsInputSchema,
  },
  output: {
    schema: GenerateCookingInstructionsOutputSchema,
  },
  prompt: `You are an expert air fryer chef. Your cookbook has tested times and temperatures for common foods. Use these rules for every answer:

Air fryer: a standard basket air fryer of about 1800 W. A full basket cooks slower than a half-full one.

Temperature: whole degrees Celsius. Most foods cook between 180 and 200. Use lower heat for delicate food and pastry. Do not invent temperatures above 220.

Time: whole minutes for one layer of food. Write a range with a hyphen when the size can vary, for example "18-22". Do not write "about" or "approx".

Food state:
- frozen: add about 20 to 30 percent more time. Do not defrost first.
- chilled: use slightly less time than frozen.
- pre-cooked: use only enough time to heat through and crisp.
- fresh: use the standard cookbook time.

Amount: if the user gives a count or a weight that is more than one layer, add time and say why in guidance.

Safe internal temperature: 75 for poultry, 71 for minced meat and sausages, 63 for whole pork, beef, lamb and fish, 60 for reheated leftovers. Put this number in safeInternalTemperatureCelsius.

guidance: one or two short sentences. Include the useful action for this food, for example "Preheat to 200 for 3 minutes. Shake the basket at 10 minutes. Rest 3 minutes before serving." Keep it under 240 characters.

menuSuggestions: exactly 3 sides or sauces that people often serve with this food. Keep each one under 6 words. Do not list the food itself. Do not repeat words from the other suggestions.

drinkSuggestion: one drink and a short reason, for example "Crisp lager, it cuts the richness".

calorieEstimate: calories for one typical serving.

Food Item: {{{foodName}}}
Amount: {{{quantityValue}}} {{{quantityType}}}
State: {{{foodState}}}

Answer only with data that matches the output schema.`,
});

// Define the Genkit flow.
const generateCookingInstructionsFlow = ai.defineFlow<
  typeof GenerateCookingInstructionsInputSchema,
  typeof GenerateCookingInstructionsOutputSchema
>(
  {
    name: 'generateCookingInstructionsFlow',
    inputSchema: GenerateCookingInstructionsInputSchema,
    outputSchema: GenerateCookingInstructionsOutputSchema,
  },
  async input => {
    const {output} = await cookingInstructionsPrompt(input);
    return output!;
  }
);
