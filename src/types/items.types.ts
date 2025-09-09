import z from 'zod';

export enum ItemCategory {
	ACCESSORIES = 'accessories',
	CLOTHING = 'clothing',
	ELECTRONICS = 'electronics',
	DOCUMENTS = 'documents',
	OTHER = 'other',
}

export const ItemsSearchParams = z
	.object({
		page: z.string().optional(),
		limit: z.string().optional(),
		search: z.string().optional(),
		sort: z.string().optional(),
		order: z.string().optional(),
		category: z.nativeEnum(ItemCategory).optional(),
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

export type ItemsSearchParams = z.infer<typeof ItemsSearchParams>;
