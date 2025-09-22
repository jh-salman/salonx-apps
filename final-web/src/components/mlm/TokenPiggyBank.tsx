'use client'

import React, { useState, useEffect } from 'react'
import { Coins, TrendingUp, Gift } from 'lucide-react'
import { Button } from '../ui/button'
import { Card, CardContent } from '../ui/card'
import { tokenAPI } from '@/lib/api'
import { toast } from 'react-hot-toast'

interface TokenWallet {
  balance: number
  lifetimeEarned: number
  lifetimeSpent: number
  recentTransactions: Array<{
    id: string
    type: string
    amount: number
    source: string
    description: string
    createdAt: string
  }>
}

export default function TokenPiggyBank() {
  const [wallet, setWallet] = useState<TokenWallet | null>(null)
  const [loading, setLoading] = useState(false)
  const [showDetails, setShowDetails] = useState(false)

  useEffect(() => {
    fetchWallet()
  }, [])

  const fetchWallet = async () => {
    try {
      setLoading(true)
      const response = await tokenAPI.getWallet()
      if (response.success) {
        setWallet(response.data)
      }
    } catch (error) {
      console.error('Error fetching token wallet:', error)
      // Don't show error toast as this is a background component
    } finally {
      setLoading(false)
    }
  }

  const formatTokens = (amount: number) => {
    if (amount >= 1000) {
      return `${(amount / 1000).toFixed(1)}K`
    }
    return amount.toString()
  }

  const getTokenColor = (balance: number) => {
    if (balance >= 10000) return 'text-purple-600'
    if (balance >= 5000) return 'text-blue-600'
    if (balance >= 1000) return 'text-green-600'
    if (balance >= 100) return 'text-yellow-600'
    return 'text-gray-600'
  }

  if (loading) {
    return (
      <div className="flex items-center space-x-2 px-3 py-2 bg-gray-50 rounded-lg">
        <Coins className="h-4 w-4 text-gray-400 animate-pulse" />
        <span className="text-sm text-gray-400">Loading...</span>
      </div>
    )
  }

  if (!wallet) {
    return null
  }

  return (
    <div className="relative">
      <Button
        variant="ghost"
        size="sm"
        onClick={() => setShowDetails(!showDetails)}
        className="flex items-center space-x-2 px-3 py-2 hover:bg-gray-50 rounded-lg transition-colors"
      >
        <div className="relative">
          <Coins className={`h-5 w-5 ${getTokenColor(wallet.balance)}`} />
          {wallet.balance > 0 && (
            <div className="absolute -top-1 -right-1 w-2 h-2 bg-green-500 rounded-full animate-pulse"></div>
          )}
        </div>
        <div className="flex flex-col items-start">
          <span className={`text-sm font-semibold ${getTokenColor(wallet.balance)}`}>
            {formatTokens(wallet.balance)}
          </span>
          <span className="text-xs text-gray-500">Tokens</span>
        </div>
      </Button>

      {showDetails && (
        <>
          <div 
            className="fixed inset-0 z-40" 
            onClick={() => setShowDetails(false)}
          />
          <Card className="absolute top-full right-0 mt-2 w-80 z-50 shadow-lg border">
            <CardContent className="p-4">
              <div className="flex items-center justify-between mb-4">
                <h3 className="text-lg font-semibold flex items-center">
                  <Coins className="h-5 w-5 mr-2 text-yellow-500" />
                  Token Piggy Bank
                </h3>
                <Button
                  variant="ghost"
                  size="sm"
                  onClick={() => setShowDetails(false)}
                  className="h-6 w-6 p-0"
                >
                  ×
                </Button>
              </div>

              {/* Balance Overview */}
              <div className="grid grid-cols-3 gap-3 mb-4">
                <div className="text-center p-2 bg-green-50 rounded-lg">
                  <div className={`text-lg font-bold ${getTokenColor(wallet.balance)}`}>
                    {wallet.balance.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-600">Balance</div>
                </div>
                <div className="text-center p-2 bg-blue-50 rounded-lg">
                  <div className="text-lg font-bold text-blue-600">
                    {wallet.lifetimeEarned.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-600">Earned</div>
                </div>
                <div className="text-center p-2 bg-purple-50 rounded-lg">
                  <div className="text-lg font-bold text-purple-600">
                    {wallet.lifetimeSpent.toLocaleString()}
                  </div>
                  <div className="text-xs text-gray-600">Spent</div>
                </div>
              </div>

              {/* Recent Transactions */}
              {wallet.recentTransactions && wallet.recentTransactions.length > 0 && (
                <div className="mb-4">
                  <h4 className="text-sm font-medium text-gray-700 mb-2">Recent Activity</h4>
                  <div className="space-y-2 max-h-32 overflow-y-auto">
                    {wallet.recentTransactions.slice(0, 3).map((tx) => (
                      <div key={tx.id} className="flex items-center justify-between text-xs">
                        <div className="flex items-center space-x-2">
                          {tx.type === 'earn' ? (
                            <TrendingUp className="h-3 w-3 text-green-500" />
                          ) : (
                            <Gift className="h-3 w-3 text-blue-500" />
                          )}
                          <span className="text-gray-600 truncate max-w-32">
                            {tx.description}
                          </span>
                        </div>
                        <span className={`font-medium ${
                          tx.type === 'earn' ? 'text-green-600' : 'text-blue-600'
                        }`}>
                          {tx.type === 'earn' ? '+' : ''}{tx.amount}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>
              )}

              {/* Quick Actions */}
              <div className="flex space-x-2">
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-xs"
                  onClick={() => {
                    setShowDetails(false)
                    // Navigate to rewards page
                    window.location.href = '/mlm/rewards'
                  }}
                >
                  <Gift className="h-3 w-3 mr-1" />
                  Rewards
                </Button>
                <Button
                  size="sm"
                  variant="outline"
                  className="flex-1 text-xs"
                  onClick={() => {
                    setShowDetails(false)
                    // Navigate to referrals page
                    window.location.href = '/mlm/referrals'
                  }}
                >
                  <TrendingUp className="h-3 w-3 mr-1" />
                  Earn More
                </Button>
              </div>

              {/* Token Value Info */}
              <div className="mt-3 pt-3 border-t text-center">
                <span className="text-xs text-gray-500">
                  100 tokens = $1 USD • 
                  <span className="text-green-600 font-medium ml-1">
                    ~${(wallet.balance / 100).toFixed(2)} value
                  </span>
                </span>
              </div>
            </CardContent>
          </Card>
        </>
      )}
    </div>
  )
}
