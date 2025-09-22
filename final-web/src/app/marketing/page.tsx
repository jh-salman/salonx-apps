'use client'

import Layout from '@/components/layout/Layout'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Badge } from '@/components/ui/badge'
import { 
  Mail, 
  MessageSquare, 
  Share2, 
  Target, 
  TrendingUp, 
  Users, 
  Calendar,
  Plus,
  Edit,
  Trash2
} from 'lucide-react'
import { useState } from 'react'
import { toast } from 'react-hot-toast'

export default function MarketingPage() {
  const [campaigns] = useState([
    {
      id: '1',
      name: 'New Client Welcome',
      type: 'Email',
      status: 'Active',
      sent: 45,
      opened: 32,
      clicked: 8,
      createdAt: '2024-01-15'
    },
    {
      id: '2',
      name: 'Holiday Special',
      type: 'SMS',
      status: 'Draft',
      sent: 0,
      opened: 0,
      clicked: 0,
      createdAt: '2024-01-20'
    }
  ])

  const handleCreateCampaign = () => {
    toast.success('Create campaign clicked')
  }

  const handleEditCampaign = (id: string) => {
    toast.success(`Edit campaign ${id}`)
  }

  const handleDeleteCampaign = (id: string) => {
    toast.success(`Delete campaign ${id}`)
  }

  const getStatusColor = (status: string) => {
    switch (status) {
      case 'Active': return 'bg-green-100 text-green-800'
      case 'Draft': return 'bg-yellow-100 text-yellow-800'
      case 'Paused': return 'bg-red-100 text-red-800'
      default: return 'bg-gray-100 text-gray-800'
    }
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Marketing</h1>
            <p className="text-gray-600 mt-1">Manage your marketing campaigns and customer outreach</p>
          </div>
          <Button onClick={handleCreateCampaign}>
            <Plus className="mr-2 h-4 w-4" />
            Create Campaign
          </Button>
        </div>

        {/* Overview Cards */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Total Campaigns</CardTitle>
              <Target className="h-4 w-4 text-blue-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">{campaigns.length}</div>
              <p className="text-xs text-gray-500">Active marketing campaigns</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Emails Sent</CardTitle>
              <Mail className="h-4 w-4 text-green-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {campaigns.reduce((acc, campaign) => acc + campaign.sent, 0)}
              </div>
              <p className="text-xs text-gray-500">This month</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Open Rate</CardTitle>
              <TrendingUp className="h-4 w-4 text-purple-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {campaigns.length > 0 ? 
                  ((campaigns.reduce((acc, c) => acc + c.opened, 0) / 
                    campaigns.reduce((acc, c) => acc + c.sent, 0)) * 100).toFixed(1) : '0'}%
              </div>
              <p className="text-xs text-gray-500">Average open rate</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="flex flex-row items-center justify-between space-y-0 pb-2">
              <CardTitle className="text-sm font-medium text-gray-600">Click Rate</CardTitle>
              <Share2 className="h-4 w-4 text-orange-600" />
            </CardHeader>
            <CardContent>
              <div className="text-2xl font-bold text-gray-900">
                {campaigns.length > 0 ? 
                  ((campaigns.reduce((acc, c) => acc + c.clicked, 0) / 
                    campaigns.reduce((acc, c) => acc + c.sent, 0)) * 100).toFixed(1) : '0'}%
              </div>
              <p className="text-xs text-gray-500">Average click rate</p>
            </CardContent>
          </Card>
        </div>

        {/* Campaigns List */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center space-x-2">
              <MessageSquare className="h-5 w-5 text-blue-600" />
              <span>Marketing Campaigns</span>
            </CardTitle>
          </CardHeader>
          <CardContent>
            <div className="space-y-4">
              {campaigns.length === 0 ? (
                <div className="text-center py-12">
                  <MessageSquare className="mx-auto h-12 w-12 text-gray-400" />
                  <h3 className="mt-2 text-sm font-medium text-gray-900">No campaigns found</h3>
                  <p className="mt-1 text-sm text-gray-500">
                    Get started by creating your first marketing campaign.
                  </p>
                </div>
              ) : (
                campaigns.map((campaign) => (
                  <div key={campaign.id} className="flex items-center justify-between p-4 border rounded-lg hover:bg-gray-50 transition-colors">
                    <div className="flex items-center space-x-4 flex-1">
                      <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center">
                        {campaign.type === 'Email' ? (
                          <Mail className="h-6 w-6 text-blue-600" />
                        ) : (
                          <MessageSquare className="h-6 w-6 text-blue-600" />
                        )}
                      </div>

                      <div className="flex-1 min-w-0">
                        <div className="flex items-center space-x-2">
                          <h3 className="font-medium text-gray-900 truncate">{campaign.name}</h3>
                          <Badge className={getStatusColor(campaign.status)}>
                            {campaign.status}
                          </Badge>
                        </div>
                        <p className="text-sm text-gray-500 capitalize">{campaign.type} Campaign</p>
                      </div>

                      <div className="flex items-center space-x-6 text-sm">
                        <div className="text-center">
                          <div className="font-medium text-gray-900">{campaign.sent}</div>
                          <div className="text-gray-500">Sent</div>
                        </div>
                        <div className="text-center">
                          <div className="font-medium text-gray-900">{campaign.opened}</div>
                          <div className="text-gray-500">Opened</div>
                        </div>
                        <div className="text-center">
                          <div className="font-medium text-gray-900">{campaign.clicked}</div>
                          <div className="text-gray-500">Clicked</div>
                        </div>
                      </div>
                    </div>

                    <div className="flex items-center space-x-2">
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleEditCampaign(campaign.id)}
                      >
                        <Edit className="h-3 w-3" />
                      </Button>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => handleDeleteCampaign(campaign.id)}
                        className="text-red-600 hover:text-red-700"
                      >
                        <Trash2 className="h-3 w-3" />
                      </Button>
                    </div>
                  </div>
                ))
              )}
            </div>
          </CardContent>
        </Card>
      </div>
    </Layout>
  )
}