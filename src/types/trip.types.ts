import z from 'zod';
import { ItemCategory } from './items.types';

export const TripType = z.object({
	id: z.string(),
	userId: z.number(),
	name: z.string(),
	destination: z.string(),
	dateStart: z.date(),
	dateEnd: z.date(),
	description: z.string(),
	createdAt: z.date(),
});

export type TripType = z.infer<typeof TripType>;

export const CreateTripRequest = z.object({
	name: z.string(),
	destination: z.string(),
	dateStart: z.string(),
	dateEnd: z.string(),
	description: z.string(),
	items: z
		.array(
			z.object({
				itemId: z.string(),
				quantity: z.number(),
			})
		)
		.optional(),
});

export type CreateTripRequest = z.infer<typeof CreateTripRequest>;

export type UpdateTripRequest = Partial<Omit<CreateTripRequest, 'userId'>>;

export type TripWithItems = TripType & {
	items: TripItem[];
};

export type Item = {
	id: string;
	key: string;
	name: string;
	category: ItemCategory;
	createdAt: Date;
};

export type TripItem = {
	id: string;
	itemId: string;
	tripId: string;
	quantity: number;
	isPackedForTrip: boolean;
	isPackedBack: boolean;
	packedForTripAt: Date | null;
	packedBackAt: Date | null;
	notes: string | null;
	createdAt: Date;
	updatedAt: Date;
	item: Item;
};

export type AddItemToTripRequest = {
	itemId: string;
	quantity?: number;
	notes?: string;
};

export type UpdateTripItemRequest = {
	quantity?: number;
	isPackedForTrip?: boolean;
	isPackedBack?: boolean;
	notes?: string;
};

export type TripListResponse = {
	trips: TripType[];
	total: number;
	page: number;
	limit: number;
};

export const TripSearchParams = z
	.object({
		page: z.string().optional(),
		limit: z.string().optional(),
		search: z.string().optional(),
		sort: z.string().optional(),
		order: z.string().optional(),
	})
	.refine(
		(data) => {
			if ((data.sort && !data.order) || (!data.sort && data.order)) {
				return false;
			}
			if (data.page !== undefined) {
				const pageNum = Number(data.page);
				if (isNaN(pageNum) || pageNum < 1) {
					return false;
				}
			}
			return true;
		},
		{
			message:
				'If sort or order is provided, both must be provided. Page must be at least 1.',
			path: ['page', 'limit', 'sort', 'order'],
		}
	);

export type TripSearchParams = z.infer<typeof TripSearchParams>;

export type TripStats = {
	totalTrips: number;
	upcomingTrips: number;
	completedTrips: number;
	totalItems: number;
	packedItems: number;
};
