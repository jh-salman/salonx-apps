import { PrismaClient } from '@prisma/client'
import { CustomError } from '../utils/customError'

const prisma = new PrismaClient()

export class BrandService {
  static async getUserBrands(userId: string) {
    // Get user tenants with role information
    const userTenants = await prisma.userTenant.findMany({
      where: {
        userId: userId,
        role: { in: ['Owner', 'Admin', 'Staff', 'Manager'] }
      },
      include: {
        tenant: {
          include: {
            colorSchema: true,
            services: {
              where: { active: true }
            },
            _count: {
              select: {
                clients: true,
                staffs: true
              } as any
            } as any
          } as any
        } as any
      } as any,
      orderBy: [
        { isDefault: 'desc' },
        { createdAt: 'asc' }
      ]
    })

    // Map the data to include role information
    return userTenants.map((userTenant: any) => ({
      ...userTenant.tenant,
      role: userTenant.role,
      isDefault: userTenant.isDefault
    }))
  }

  static async createBrand(userId: string, data: any) {
    const { name, subdomain, description } = data

    // Check if subdomain is available
    const existingBrand = await prisma.tenant.findUnique({
      where: { subdomain } as any
    })

    if (existingBrand) {
      throw new CustomError('Subdomain already taken', 400)
    }

    const brand = await prisma.tenant.create({
      data: {
        name,
        subdomain,
        description,
        domain: `${subdomain}.salonx.com`,
        businessHours: {
          monday: { open: '09:00', close: '18:00', isOpen: true },
          tuesday: { open: '09:00', close: '18:00', isOpen: true },
          wednesday: { open: '09:00', close: '18:00', isOpen: true },
          thursday: { open: '09:00', close: '18:00', isOpen: true },
          friday: { open: '09:00', close: '18:00', isOpen: true },
          saturday: { open: '09:00', close: '17:00', isOpen: true },
          sunday: { open: '10:00', close: '16:00', isOpen: false }
        },
        colorSchema: {
          create: {
            // Default colors
          } as any
        },
        memberships: {
          create: {
            userId: userId,
            role: 'Owner',
            isDefault: true
          } as any
        } as any
      } as any,
      include: {
        colorSchema: true
      } as any
    })

    return brand
  }

  static async getBrandById(brandId: string, userId: string) {
    const brand = await prisma.tenant.findFirst({
      where: {
        id: brandId,
        memberships: {
          some: {
            userId: userId,
            role: { in: ['Owner', 'Admin', 'Staff', 'Manager'] }
          } as any
        } as any
      },
      include: {
        colorSchema: true,
        services: {
          where: { active: true },
          include: {
            category: true
          } as any
        },
        serviceCategories: true,
        staffs: {
          where: { status: 'active' }
        } as any
      } as any
    })

    if (!brand) {
      throw new CustomError('Brand not found', 404)
    }

    return brand
  }

  static async updateBrand(brandId: string, userId: string, data: any) {
    const brand = await prisma.tenant.findFirst({
      where: {
        id: brandId,
        memberships: {
          some: {
            userId: userId,
            role: { in: ['Owner', 'Admin'] }
          } as any
        } as any
      } as any
    })

    if (!brand) {
      throw new CustomError('Brand not found', 404)
    }

    return await prisma.tenant.update({
      where: { id: brandId },
      data,
      include: {
        colorSchema: true
      } as any
    })
  }

  static async updateBrandColors(brandId: string, userId: string, colors: any) {
    const brand = await prisma.tenant.findFirst({
      where: {
        id: brandId,
        memberships: {
          some: {
            userId: userId,
            role: { in: ['Owner', 'Admin'] }
          } as any
        } as any
      } as any
    })

    if (!brand) {
      throw new CustomError('Brand not found', 404)
    }

    return await (prisma as any).brandColorSchema.upsert({
      where: { tenantId: brandId },
      update: colors,
      create: {
        tenantId: brandId,
        ...colors
      } as any
    })
  }

  static async addService(brandId: string, userId: string, serviceData: any) {
    const brand = await prisma.tenant.findFirst({
      where: {
        id: brandId,
        memberships: {
          some: {
            userId: userId,
            role: { in: ['Owner', 'Admin'] }
          } as any
        } as any
      } as any
    })

    if (!brand) {
      throw new CustomError('Brand not found', 404)
    }

    return await prisma.service.create({
      data: {
        ...serviceData,
        tenantId: brandId
      },
      include: {
        category: true
      } as any
    })
  }

  static async getBrandServices(brandId: string) {
    return await prisma.service.findMany({
      where: {
        tenantId: brandId,
        active: true
      },
      include: {
        category: true
      },
      orderBy: {
        name: 'asc'
      } as any
    })
  }

  static async getBrandBySubdomain(subdomain: string) {
    const brand = await prisma.tenant.findUnique({
      where: {
        subdomain,
        isActive: true,
        isPublished: true
      } as any,
      include: {
        colorSchema: true,
        services: {
          where: { active: true },
          include: {
            category: true
          } as any
        },
        serviceCategories: true
      } as any
    })

    if (!brand) {
      throw new CustomError('Brand not found', 404)
    }

    return brand
  }

  static async createServiceCategory(brandId: string, userId: string, categoryData: any) {
    const brand = await prisma.tenant.findFirst({
      where: {
        id: brandId,
        memberships: {
          some: {
            userId: userId,
            role: { in: ['Owner', 'Admin'] }
          } as any
        } as any
      } as any
    })

    if (!brand) {
      throw new CustomError('Brand not found', 404)
    }

    return await prisma.serviceCategory.create({
      data: {
        ...categoryData,
        tenantId: brandId
      } as any
    })
  }

  static async getBrandCategories(brandId: string) {
    return await prisma.serviceCategory.findMany({
      where: {
        tenantId: brandId
      },
      orderBy: {
        sort: 'asc'
      } as any
    })
  }
}
