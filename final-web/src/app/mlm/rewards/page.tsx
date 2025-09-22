'use client'

import React, { useState, useEffect } from 'react'
import { 
  Gift, 
  Coins,
  Calendar,
  Zap,
  ShoppingCart,
  Star,
  Clock,
  CheckCircle,
  AlertCircle,
  RefreshCw,
  Filter
} from 'lucide-react'
import Layout from '@/components/layout/Layout'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { Button } from '@/components/ui/button'
import { Badge } from '@/components/ui/badge'
import { tokenAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface TokenReward {
  id: string
  name: string
  description: string
  tokenCost: number
  rewardType: string
  rewardValue?: number
  canAfford: boolean
  available: boolean
  maxRedemptions?: number
  currentRedemptions: number
  validFrom?: string
  validUntil?: string
  rewardData: any
}

interface TokenWallet {
  balance: number
  lifetimeEarned: number
  lifetimeSpent: number
}

export default function RewardsPage() {
  const [rewards, setRewards] = useState<TokenReward[]>([])
  const [wallet, setWallet] = useState<TokenWallet | null>(null)
  const [loading, setLoading] = useState(true)
  const [redeeming, setRedeeming] = useState<string | null>(null)
  const [filter, setFilter] = useState<'all' | 'affordable' | 'subscription' | 'discount' | 'feature'>('all')

  useEffect(() => {
    fetchRewardsData()
  }, [])

  const fetchRewardsData = async () => {
    try {
      setLoading(true)
      const [rewardsRes, walletRes] = await Promise.all([
        tokenAPI.getRewards(),
        tokenAPI.getWallet()
      ])

      if (rewardsRes.success) setRewards(rewardsRes.data)
      if (walletRes.success) setWallet(walletRes.data)
    } catch (error) {
      console.error('Error fetching rewards data:', error)
      toast.error('Failed to load rewards')
    } finally {
      setLoading(false)
    }
  }

  const redeemReward = async (rewardId: string) => {
    try {
      setRedeeming(rewardId)
      const response = await tokenAPI.redeemReward(rewardId)
      if (response.success) {
        toast.success(response.message)
        fetchRewardsData() // Refresh data
      }
    } catch (error: any) {
      toast.error(error.response?.data?.message || 'Failed to redeem reward')
    } finally {
      setRedeeming(null)
    }
  }

  const getRewardTypeIcon = (type: string) => {
    switch (type) {
      case 'subscription_waiver': return <Calendar className="h-6 w-6 text-blue-500" />
      case 'service_discount': return <ShoppingCart className="h-6 w-6 text-green-500" />
      case 'feature_unlock': return <Zap className="h-6 w-6 text-purple-500" />
      case 'partner_product': return <Star className="h-6 w-6 text-orange-500" />
      case 'cash_equivalent': return <Coins className="h-6 w-6 text-yellow-500" />
      default: return <Gift className="h-6 w-6 text-gray-500" />
    }
  }

  const getRewardTypeBadge = (type: string) => {
    switch (type) {
      case 'subscription_waiver': return { text: 'Subscription', color: 'bg-blue-100 text-blue-800' }
      case 'service_discount': return { text: 'Discount', color: 'bg-green-100 text-green-800' }
      case 'feature_unlock': return { text: 'Feature', color: 'bg-purple-100 text-purple-800' }
      case 'partner_product': return { text: 'Product', color: 'bg-orange-100 text-orange-800' }
      case 'cash_equivalent': return { text: 'Cash', color: 'bg-yellow-100 text-yellow-800' }
      default: return { text: 'Reward', color: 'bg-gray-100 text-gray-800' }
    }
  }

  const filteredRewards = rewards.filter(reward => {
    switch (filter) {
      case 'affordable': return reward.canAfford
      case 'subscription': return reward.rewardType === 'subscription_waiver'
      case 'discount': return reward.rewardType === 'service_discount'
      case 'feature': return reward.rewardType === 'feature_unlock'
      default: return true
    }
  })

  const getAvailabilityStatus = (reward: TokenReward) => {
    if (!reward.available) return { icon: <AlertCircle className="h-4 w-4" />, text: 'Unavailable', color: 'text-red-500' }
    if (!reward.canAfford) return { icon: <Coins className="h-4 w-4" />, text: 'Need more tokens', color: 'text-yellow-500' }
    return { icon: <CheckCircle className="h-4 w-4" />, text: 'Ready to redeem', color: 'text-green-500' }
  }

  if (loading) {
    return (
      <Layout>
        <div className="space-y-6">
          <div className="flex items-center justify-between">
            <h1 className="text-3xl font-bold text-gray-900">Rewards Store</h1>
            <div className="animate-pulse bg-gray-200 h-10 w-24 rounded"></div>
          </div>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {[1, 2, 3, 4, 5, 6].map((i) => (
              <div key={i} className="animate-pulse bg-gray-200 h-64 rounded-lg"></div>
            ))}
          </div>
        </div>
      </Layout>
    )
  }

  return (
    <Layout>
      <div className="space-y-6">
        {/* Header */}
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-3xl font-bold text-gray-900">Rewards Store</h1>
            <p className="text-gray-600">Redeem your tokens for valuable rewards and benefits</p>
          </div>
          <Button onClick={fetchRewardsData} disabled={loading}>
            <RefreshCw className={`h-4 w-4 mr-2 ${loading ? 'animate-spin' : ''}`} />
            Refresh
          </Button>
        </div>

        {/* Wallet Summary */}
        <Card className="bg-gradient-to-r from-yellow-50 to-green-50 border-yellow-200">
          <CardContent className="p-6">
            <div className="flex items-center justify-between">
              <div className="flex items-center space-x-4">
                <div className="p-3 bg-yellow-100 rounded-full">
                  <Coins className="h-8 w-8 text-yellow-600" />
                </div>
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">
                    {(wallet?.balance || 0).toLocaleString()} Tokens
                  </h2>
                  <p className="text-gray-600">
                    Available to spend • Worth ~${((wallet?.balance || 0) / 100).toFixed(2)} USD
                  </p>
                </div>
              </div>
              <div className="text-right">
                <p className="text-sm text-gray-600">Exchange Rate</p>
                <p className="font-semibold">100 tokens = $1 USD</p>
              </div>
            </div>
          </CardContent>
        </Card>

        {/* Filter Bar */}
        <div className="flex items-center space-x-4">
          <Filter className="h-5 w-5 text-gray-500" />
          <div className="flex space-x-2">
            {[
              { key: 'all', label: 'All Rewards' },
              { key: 'affordable', label: 'Can Afford' },
              { key: 'subscription', label: 'Subscription' },
              { key: 'discount', label: 'Discounts' },
              { key: 'feature', label: 'Features' }
            ].map((filterOption) => (
              <Button
                key={filterOption.key}
                variant={filter === filterOption.key ? 'default' : 'outline'}
                size="sm"
                onClick={() => setFilter(filterOption.key as any)}
              >
                {filterOption.label}
              </Button>
            ))}
          </div>
        </div>

        {/* Rewards Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filteredRewards.map((reward) => {
            const badgeInfo = getRewardTypeBadge(reward.rewardType)
            const availabilityStatus = getAvailabilityStatus(reward)
            
            return (
              <Card key={reward.id} className={`transition-all hover:shadow-lg ${
                reward.canAfford && reward.available ? 'border-green-200 hover:border-green-300' : ''
              }`}>
                <CardHeader className="pb-3">
                  <div className="flex items-center justify-between">
                    {getRewardTypeIcon(reward.rewardType)}
                    <Badge className={badgeInfo.color}>
                      {badgeInfo.text}
                    </Badge>
                  </div>
                  <CardTitle className="text-lg">{reward.name}</CardTitle>
                </CardHeader>
                <CardContent className="space-y-4">
                  <p className="text-sm text-gray-600">{reward.description}</p>
                  
                  {/* Token Cost */}
                  <div className="flex items-center justify-between p-3 bg-gray-50 rounded-lg">
                    <span className="text-sm font-medium text-gray-700">Cost:</span>
                    <div className="flex items-center space-x-2">
                      <Coins className="h-4 w-4 text-yellow-500" />
                      <span className="font-bold text-gray-900">
                        {reward.tokenCost.toLocaleString()} tokens
                      </span>
                    </div>
                  </div>

                  {/* Reward Value */}
                  {reward.rewardValue && (
                    <div className="flex items-center justify-between p-3 bg-blue-50 rounded-lg">
                      <span className="text-sm font-medium text-gray-700">Value:</span>
                      <span className="font-bold text-blue-600">
                        ${reward.rewardValue.toFixed(2)}
                      </span>
                    </div>
                  )}

                  {/* Availability */}
                  <div className="flex items-center space-x-2">
                    <span className={availabilityStatus.color}>
                      {availabilityStatus.icon}
                    </span>
                    <span className={`text-sm ${availabilityStatus.color}`}>
                      {availabilityStatus.text}
                    </span>
                  </div>

                  {/* Redemption Limit */}
                  {reward.maxRedemptions && (
                    <div className="text-xs text-gray-500">
                      {reward.currentRedemptions}/{reward.maxRedemptions} redeemed
                    </div>
                  )}

                  {/* Validity */}
                  {reward.validUntil && (
                    <div className="flex items-center space-x-1 text-xs text-gray-500">
                      <Clock className="h-3 w-3" />
                      <span>Expires: {new Date(reward.validUntil).toLocaleDateString()}</span>
                    </div>
                  )}

                  {/* Redeem Button */}
                  <Button 
                    className="w-full"
                    disabled={!reward.canAfford || !reward.available || redeeming === reward.id}
                    onClick={() => redeemReward(reward.id)}
                  >
                    {redeeming === reward.id ? (
                      <>
                        <RefreshCw className="h-4 w-4 mr-2 animate-spin" />
                        Redeeming...
                      </>
                    ) : !reward.available ? (
                      'Not Available'
                    ) : !reward.canAfford ? (
                      `Need ${(reward.tokenCost - (wallet?.balance || 0)).toLocaleString()} more tokens`
                    ) : (
                      <>
                        <Gift className="h-4 w-4 mr-2" />
                        Redeem Now
                      </>
                    )}
                  </Button>
                </CardContent>
              </Card>
            )
          })}
        </div>

        {/* No Rewards Message */}
        {filteredRewards.length === 0 && (
          <Card>
            <CardContent className="text-center py-12">
              <Gift className="h-16 w-16 text-gray-400 mx-auto mb-4" />
              <h3 className="text-lg font-medium text-gray-900 mb-2">
                {filter === 'affordable' ? 'No affordable rewards' : 'No rewards found'}
              </h3>
              <p className="text-gray-600 mb-4">
                {filter === 'affordable' 
                  ? 'Earn more tokens to unlock rewards!' 
                  : 'Check back later for new rewards.'}
              </p>
              {filter === 'affordable' && (
                <Button onClick={() => window.location.href = '/mlm/referrals'}>
                  <Coins className="h-4 w-4 mr-2" />
                  Earn More Tokens
                </Button>
              )}
            </CardContent>
          </Card>
        )}

        {/* Earning Tips */}
        {wallet && wallet.balance < 500 && (
          <Card className="bg-blue-50 border-blue-200">
            <CardHeader>
              <CardTitle className="flex items-center text-blue-800">
                <Zap className="h-5 w-5 mr-2" />
                Earn More Tokens
              </CardTitle>
            </CardHeader>
            <CardContent>
              <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
                <div className="text-center p-4">
                  <div className="w-12 h-12 bg-blue-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Gift className="h-6 w-6 text-blue-600" />
                  </div>
                  <h3 className="font-semibold text-blue-900 mb-2">Refer Friends</h3>
                  <p className="text-sm text-blue-700">Earn 500 tokens for each successful referral</p>
                </div>
                <div className="text-center p-4">
                  <div className="w-12 h-12 bg-green-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <Star className="h-6 w-6 text-green-600" />
                  </div>
                  <h3 className="font-semibold text-blue-900 mb-2">Reach Milestones</h3>
                  <p className="text-sm text-blue-700">Get bonus tokens for achieving referral goals</p>
                </div>
                <div className="text-center p-4">
                  <div className="w-12 h-12 bg-purple-100 rounded-full flex items-center justify-center mx-auto mb-3">
                    <CheckCircle className="h-6 w-6 text-purple-600" />
                  </div>
                  <h3 className="font-semibold text-blue-900 mb-2">Stay Active</h3>
                  <p className="text-sm text-blue-700">Regular platform usage earns bonus tokens</p>
                </div>
              </div>
            </CardContent>
          </Card>
        )}
      </div>
    </Layout>
  )
}
